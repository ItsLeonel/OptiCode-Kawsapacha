import { calendarDate, invalidField } from '../domain/postharvest'
import type { ActivityRegistrationRepository, ActivityRegistrationServices } from './ports/activity-registration.repository'
import { validateCareAction } from '../domain/care-validation'
import type { CreateActivityInput } from './activity-input'
import { VALID_ACTIVITY_TYPES } from '../domain/activity-types'

export function createActivityRegistrationService(repository:ActivityRegistrationRepository,services:ActivityRegistrationServices) {
const {assertGardenAccess,harvestPlant,evaluateActivityReward,syncUserMissionsAndBadges,calculateDayLunarInfo}=services
return async function createGardenActivity(input: CreateActivityInput) {
  const {
    gardenId,
    actorUserId,
    type,
    performedDate,
    notes = '',
    clientActivityId,
    evidenceFile,
  } = input
  const details: Record<string, unknown> = { ...(input.details ?? {}) }
  let targetKind = input.targetKind
  let plantId = input.plantId
  let plotIndex = input.plotIndex

  // 1. Validar acceso al huerto
  await assertGardenAccess(gardenId, actorUserId)

  // 2. Validar tipo de actividad
  if (!VALID_ACTIVITY_TYPES.includes(type)) {
    throw new Error(`Tipo de actividad inválido: "${type}".`)
  }

  // La etapa del Espejo Digital solo puede declararse con evidencia real;
  // esta regla debe vivir también en el servidor, no solo en React.
  if (type === 'observation' && (details.growthStage !== undefined || details.visualProfile !== undefined) && !evidenceFile) {
    throw Object.assign(new Error('Para documentar una etapa o perfil visual, adjunta una fotografía real.'), { code: 'EVIDENCE_REQUIRED' })
  }

  // 3. Validar fecha (formato y no futura considerando hora de Ecuador UTC-5)
  if (!calendarDate(performedDate)) invalidField('performedDate', 'Indica una fecha válida en formato YYYY-MM-DD.')
  if (!['plot', 'plant', 'garden'].includes(targetKind)) invalidField('targetKind', 'Selecciona una ubicación válida.')
  if (targetKind === 'plot' && (!Number.isInteger(plotIndex) || Number(plotIndex) < 0 || Number(plotIndex) > 5)) {
    invalidField('plotIndex', 'Selecciona una parcela de 0 a 5.')
  }
  const todayEcuador = new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const todayUtc = new Date().toISOString().slice(0, 10)
  const maxAllowedDate = todayEcuador > todayUtc ? todayEcuador : todayUtc
  if (performedDate > maxAllowedDate) {
    throw new Error('La fecha de la actividad no puede ser posterior al día de hoy.')
  }

  // 3b. Validar horas trabajadas opcionales (0.25 a 16 h)
  const rawHours = input.hoursWorked !== undefined && input.hoursWorked !== null
    ? input.hoursWorked
    : details.hoursWorked
  let hoursWorked: number | null = null
  if (rawHours !== undefined && rawHours !== null && rawHours !== '') {
    const parsedHours = typeof rawHours === 'number' || typeof rawHours === 'string' ? Number(rawHours) : NaN
    if (!Number.isFinite(parsedHours) || parsedHours < 0.25 || parsedHours > 16) {
      invalidField('hoursWorked', 'Las horas trabajadas deben ser un número entre 0.25 y 16 horas por actividad.')
    }
    hoursWorked = Math.round(parsedHours * 100) / 100
    details.hoursWorked = hoursWorked
  }

  // 3c. Adjuntar fase lunar orientativa (si el asesor lunar fue inyectado)
  let lunarPhase: string | null = null
  if (calculateDayLunarInfo) {
    try {
      const lunarInfo = calculateDayLunarInfo(performedDate, 'America/Guayaquil')
      lunarPhase = lunarInfo.kichwaName
      if (!details.lunarStage) details.lunarStage = lunarInfo.phase
      if (!details.lunarLabel) details.lunarLabel = lunarInfo.phaseName
    } catch {
      lunarPhase = null
    }
  }

  // 4. Idempotencia: si ya existe una actividad con el clientActivityId, devolverla
  if (clientActivityId) {
    const existing = await repository.findClientActivity(clientActivityId)
    if (existing) {
      if (existing.gardenId !== gardenId || existing.actorUserId !== actorUserId) {
        throw Object.assign(new Error('El identificador de actividad ya pertenece a otra operación o cuenta.'), { code: 'ACTIVITY_ID_CONFLICT' })
      }
      return { activity: existing, isDuplicate: true, reward: null }
    }
  }

  if (type === 'postharvest') {
    if (typeof details.sourceHarvestId !== 'string' || !details.sourceHarvestId.trim()) {
      invalidField('sourceHarvestId', 'Selecciona la cosecha de origen antes de registrar la poscosecha.')
    }
    if (targetKind !== 'plot') invalidField('targetKind', 'La etapa debe conservar la parcela de su cosecha.')
  }

  // 5. Validar objetivo según tipo de actividad (Espacios sembrados vs no sembrados)
  const isPlantCareType = ['watering', 'fertilizing', 'weeding', 'hilling', 'plant_bath', 'harvest'].includes(type)
  let plantRecord = null

  if (isPlantCareType) {
    if (targetKind === 'plot') {
      if (plotIndex === null || plotIndex === undefined || plotIndex < 0 || plotIndex >= 6) {
        throw new Error('Índice de parcela inválido (debe ser entre 0 y 5).')
      }
      // Verificar si hay una planta viva en esa parcela
      const plantInPlot = await repository.findPlantInPlot(gardenId,plotIndex as number)
      if (!plantInPlot) {
        throw new Error('Ese espacio no tiene una planta sembrada. En espacios vacíos solo se permite la preparación del terreno.')
      }
      // La siembra PENDING ya existe en el huerto: sus cuidados no esperan revisión MSP.
      targetKind = 'plant'
      plantId = plantInPlot.id
      plantRecord = plantInPlot
    } else if (targetKind === 'garden') {
      throw new Error('Los cuidados del cultivo (riego, abonado, limpieza, aporque o cosecha) deben aplicarse a una planta específica, no a todo el huerto.')
    } else if (targetKind === 'plant') {
      if (!plantId) {
        throw new Error('Se requiere especificar plantId cuando el objetivo es una planta.')
      }
      plantRecord = await repository.findPlant(plantId as string)
      if (!plantRecord || plantRecord.realGardenId !== gardenId) {
        throw new Error('La planta seleccionada no pertenece a este huerto.')
      }
      if (plantRecord.archivedAt || plantRecord.lifecycleStatus === 'REMOVED') {
        throw new Error('La planta seleccionada no se encuentra activa en el huerto.')
      }
      // El estado de verificación de la siembra no impide registrar cuidados.
      plotIndex = plantRecord.plotIndex
    }
  } else if (type === 'preparation') {
    if (targetKind === 'plant') {
      throw new Error('No se puede preparar el terreno en una parcela que ya tiene una planta sembrada.')
    } else if (targetKind === 'plot') {
      if (plotIndex === null || plotIndex === undefined || plotIndex < 0 || plotIndex >= 6) {
        throw new Error('Índice de parcela inválido (debe ser entre 0 y 5).')
      }
      const plantInPlot = await repository.findPlantInPlot(gardenId,plotIndex as number)
      if (plantInPlot) {
        throw new Error('Ese espacio ya tiene una planta sembrada. No se puede realizar preparación del terreno.')
      }
    }
  } else if (targetKind === 'plant') {
    if (!plantId) {
      throw new Error('Se requiere especificar plantId cuando el objetivo es una planta.')
    }
    plantRecord = await repository.findPlant(plantId as string)
    if (!plantRecord || plantRecord.realGardenId !== gardenId) {
      throw new Error('La planta seleccionada no pertenece a este huerto.')
    }
    if (plantRecord.archivedAt || plantRecord.lifecycleStatus === 'REMOVED') {
      throw new Error('La planta seleccionada no se encuentra activa en el huerto.')
    }
    if (type === 'sowing') {
      throw Object.assign(
        new Error(`El Espacio ${(plantRecord.plotIndex ?? 0) + 1} ya está ocupado por «${plantRecord.customName || plantRecord.species.name}».`),
        { code: 'PLOT_OCCUPIED' }
      )
    }
    plotIndex = plantRecord.plotIndex
  } else if (targetKind === 'plot') {
    if (plotIndex === null || plotIndex === undefined || plotIndex < 0 || plotIndex >= 6) {
      throw new Error('Índice de parcela inválido (debe ser entre 0 y 5).')
    }
    const plantInPlot = await repository.findPlantInPlot(gardenId,plotIndex as number)
    if (plantInPlot) {
      if (type === 'sowing') {
        throw Object.assign(
          new Error(`El Espacio ${plotIndex + 1} ya está ocupado por una planta activa.`),
          { code: 'PLOT_OCCUPIED' }
        )
      }
    }
  } else if (type === 'sowing') {
    throw new Error('La siembra debe registrarse en un espacio o planta específica del huerto.')
  }

  // No impedir nuevas actividades porque una anterior siga PENDING.
  // La idempotencia por clientActivityId, los límites diarios de recompensas
  // y la validación de frecuencia de cuidados siguen protegiendo de duplicados.

  // 6. Sincronización con cuidados y cosechas existentes
  let linkedCareLogId: string | null = null
  let linkedHarvestRecordId: string | null = null

  if (targetKind === 'plant' && plantId) {
    // Si es riego, abonado, limpieza/mantenimiento o baño de las plantas, registrar CareLog
    if (type === 'watering' || type === 'fertilizing' || type === 'weeding' || type === 'plant_bath') {
      const actionType =
        type === 'watering'
          ? 'WATERING'
          : type === 'fertilizing'
            ? 'FERTILIZER'
            : type === 'weeding'
              ? 'PRUNING'
              : 'OTHER'

      // Validar sobrecuidado antes de registrar el cuidado (no aplica límite de sobrecuidado a plant_bath)
      if (actionType !== 'OTHER') {
        const plantForCare = await repository.findPlantForCare(plantId as string)
        if (plantForCare) {
          const careValidation = await validateCareAction(plantId, actionType, {
            lifecycleStatus: plantForCare.lifecycleStatus,
            species: plantForCare.species,
            careLogs: plantForCare.careLogs,
            plantingDate: plantForCare.plantingDate,
            lastHarvestDate: plantForCare.lastHarvestDate,
          })
          if (!careValidation.allowed) {
            throw Object.assign(new Error(careValidation.warningMessage), { code: 'CARE_OVERUSE' })
          }
        }
      }

      const careLog = await repository.createCareLog({
          plantId,
          actionType,
          notes: notes || `Registrado desde Bitácora Viva (${type})`,
          userId: actorUserId,
          performedAt: new Date(performedDate + 'T12:00:00.000Z'),
        })
      linkedCareLogId = careLog.id
    } else if (type === 'hilling') {
      // Validar que no se repita aporque en los últimos 7 días
      const recentHilling = await repository.findRecentHilling(plantId as string,new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10))
      if (recentHilling) {
        throw Object.assign(
          new Error('La planta ya cuenta con aporque reciente en su base. El exceso de aporque puede compactar la tierra o cubrir tallos tiernos.'),
          { code: 'CARE_OVERUSE' }
        )
      }
    }

    // Si es cosecha, invocar la lógica existente de cosecha (bodega + estado de planta)
    if (type === 'harvest') {
      const quantityStr = typeof details.quantity === 'number'
        ? `${details.quantity} ${details.unit || 'unidades'}`
        : '1 cosecha'
      const harvestRecord = await harvestPlant(
        plantId,
        quantityStr,
        notes || 'Cosecha registrada desde Bitácora Viva',
        actorUserId
      )
      linkedHarvestRecordId = harvestRecord.id
    }
  }

  // 7. Persistir la actividad en la base de datos
  const activity = await repository.createActivity({
      gardenId,
      actorUserId,
      type,
      performedDate,
      targetKind,
      plantId: targetKind === 'plant' ? plantId : null,
      plotIndex: targetKind === 'plot' ? plotIndex : (plantRecord ? plantRecord.plotIndex : null),
      notes: notes.slice(0, 2000),
      details: JSON.stringify(details),
      hoursWorked,
      lunarPhase,
      clientActivityId: clientActivityId || null,
      careLogId: linkedCareLogId,
      harvestRecordId: linkedHarvestRecordId,
      reviewStatus: 'APPROVED', // Válida al registrarse; reviewedAt null hasta una auditoría MSP.
    })

  // 8. Si se adjuntó fotografía de evidencia, persistirla
  if (evidenceFile) {
    await repository.createEvidence({
        activityId: activity.id,
        filePath: evidenceFile.path,
        fileUrl: `/uploads/activities/${evidenceFile.filename}`,
        mimeType: evidenceFile.mimetype,
        fileSize: evidenceFile.size,
      })
  }

  // La actividad queda activa y sus Semillas se acreditan de inmediato.
  // El MSP puede verificarla después sin duplicar los puntos, o invalidarla y revertirlos.
  const reward = await evaluateActivityReward({
    id: activity.id,
    actorUserId,
    type,
    performedDate,
    targetKind,
    plantId: activity.plantId,
    plotIndex: activity.plotIndex,
  })
  await syncUserMissionsAndBadges(actorUserId)

  // 11. Retornar actividad completa con evidencias
  const fullActivity = await repository.findFullActivity(activity.id)

  return {
    activity: fullActivity,
    isDuplicate: false,
    reward,
  }
}
}
