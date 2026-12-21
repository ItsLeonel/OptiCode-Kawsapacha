import { PLANT_STATES, type GardenPlant, type PlantState } from '../garden'
import { isGrowthStage, type GrowthStage } from '../growth-stages'
import { isPlantVisualProfile, type PlantVisualProfile } from '../plant-visual-profile'
import { validDate } from '../plant-record'
import {
  validatePostharvest,
  SOWING_METHODS,
  POSTHARVEST_STEPS,
  HARVEST_PARTS,
  type PostHarvestStep,
  type SowingMethod,
  type HarvestPart,
} from './postharvest-cycle'

export const ACTIVITY_TYPES = {
  preparation: 'Preparación del terreno',
  weeding: 'Limpieza y deshierbe',
  sowing: 'Siembra',
  watering: 'Riego',
  fertilizing: 'Abonado',
  hilling: 'Aporque',
  plant_bath: 'Baño de las plantas',
  observation: 'Seguimiento del crecimiento',
  harvest: 'Cosecha',
  sowing_ritual: 'Ritual de siembra',
  gratitude_ritual: 'Ritual de gratitud',
  signage: 'Señalética medicinal',
  postharvest: 'Poscosecha y conservación',
} as const
export type ActivityType = keyof typeof ACTIVITY_TYPES
export type ActivityTarget = { kind: 'garden' } | { kind: 'plot'; plot: number } | { kind: 'plant'; plantId: string; plot: number }
export type ActivityDetails = {
  method?: string; material?: string; quantity?: number; unit?: 'L' | 'kg' | 'g' | 'unidades'
  heightCm?: number; state?: PlantState; growthStage?: GrowthStage; visualProfile?: PlantVisualProfile
  destinationPlot?: number; harvestMode?: 'partial' | 'complete'; releasePlot?: boolean
  sowingMethod?: SowingMethod; harvestedPart?: HarvestPart; traditionalTemperature?: 'hot' | 'cold' | 'unknown'
  sourceHarvestId?: string; postharvestStep?: PostHarvestStep; batchCode?: string; packageDate?: string; expiryDate?: string
  storagePlace?: string; storageLabel?: string
  hoursWorked?: number; lunarStage?: 'dark' | 'waxing' | 'full' | 'waning'; lunarLabel?: string
  ancestralPractice?: string; bathPreparation?: string
}
export type GardenActivity = {
  id: string; gardenId: string; type: ActivityType; date: string; responsible: string; target: ActivityTarget
  notes: string; photoIds: string[]; photos?: string[]; details: ActivityDetails; createdAt: string
  validation: 'local-v1'; voidedAt?: string; voidReason?: string
  hoursWorked?: number | null; lunarPhase?: string | null
  reviewStatus?: string; reviewedById?: string; reviewReason?: string; reviewedAt?: string
  /** Enlaces únicos a registros SQLite: permiten evitar actividades duplicadas en Bitácora. */
  careLogId?: string | null; harvestRecordId?: string | null
}
export type ActivityDraft = Omit<GardenActivity, 'gardenId' | 'createdAt' | 'validation' | 'photoIds' | 'photos'> & { photo?: Blob }

export function activityKey(activity: Pick<GardenActivity, 'type' | 'date' | 'responsible' | 'target' | 'notes' | 'details'> & { photoIds?: readonly string[] }) {
  const target = activity.target.kind === 'garden' ? 'garden' : activity.target.kind === 'plot' ? `plot:${activity.target.plot}` : `plant:${activity.target.plantId}`
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
  const details = Object.entries(activity.details).filter(([, value]) => value !== undefined && value !== '').sort(([a], [b]) => a.localeCompare(b))
  // A new photographic evidence is a separate record even with identical notes.
  // Daily reward limits remain independent of this record deduplication.
  return JSON.stringify([activity.type, activity.date, target, normalize(activity.responsible), normalize(activity.notes), details, [...(activity.photoIds ?? [])].sort()])
}

export function validateActivity(activity: GardenActivity, plants: readonly GardenPlant[], events: readonly GardenActivity[] = []): string | null {
  if (!Object.hasOwn(ACTIVITY_TYPES, activity.type)) return 'Selecciona una actividad válida.'
  if (!validDate(activity.date)) return 'Indica una fecha válida, hasta hoy.'
  if (activity.responsible.trim().length < 2 || activity.responsible.length > 100) return 'Indica quién realizó la actividad (2–100 caracteres).'
  if (activity.notes.length > 2000) return 'Usa hasta 2000 caracteres para las observaciones.'
  const target = activity.target
  if (!['garden', 'plot', 'plant'].includes(target.kind)) return 'Selecciona el huerto, un espacio o una planta.'
  if (target.kind !== 'garden' && (!Number.isInteger(target.plot) || target.plot < 0 || target.plot >= 6)) return 'Selecciona un espacio válido.'
  const plant = target.kind === 'plant' ? plants.find(item => item.id === target.plantId) : undefined
  if (target.kind === 'plant' && (!plant || plant.archivedAt || plant.plot !== target.plot)) return 'La planta ya no ocupa ese espacio. Revisa la ubicación antes de guardar.'
  const plantInPlot = target.kind === 'plot' ? plants.find(item => !item.archivedAt && item.plot === target.plot) : undefined
  // Una planta sembrada permanece disponible para cuidados, incluso si el MSP
  // aún no auditó registros históricos. Solo se impide ocupar dos veces la parcela.
  if (plantInPlot && (activity.type === 'sowing' || activity.type === 'preparation')) {
    return `El Espacio ${plantInPlot.plot + 1} ya está ocupado por «${plantInPlot.name}».`
  }
  if (plant && activity.type === 'preparation') {
    return `El Espacio ${plant.plot + 1} ya está ocupado por «${plant.name}».`
  }
  if (['sowing', 'hilling', 'plant_bath', 'observation', 'harvest', 'signage'].includes(activity.type) && !plant) return 'Esta actividad requiere una planta registrada. Primero registra la planta en el espacio correspondiente.'
  if (plant?.plantedOn && activity.date < plant.plantedOn) return 'La actividad no puede ser anterior a la siembra registrada.'
  if (activity.type === 'sowing' && plant?.plantedOn && plant.plantedOn !== activity.date) return 'La fecha debe coincidir con la siembra de la ficha. Corrige la ficha si es necesario.'
  const detail = activity.details
  if ((detail.heightCm !== undefined || detail.state !== undefined || detail.growthStage !== undefined || detail.visualProfile !== undefined) && activity.type !== 'observation') return 'Las medidas y el estado se documentan mediante una actividad de seguimiento.'
  if (detail.destinationPlot !== undefined) return 'El cambio de espacio por replante ya no está habilitado.'
  if (detail.harvestMode !== undefined && activity.type !== 'harvest') return 'El tipo de cosecha corresponde a una actividad de cosecha.'
  if (detail.sowingMethod !== undefined && activity.type !== 'sowing') return 'El método de propagación corresponde a la siembra.'
  if (detail.sowingMethod && !Object.hasOwn(SOWING_METHODS, detail.sowingMethod)) return 'Método de siembra inválido.'
  if (detail.harvestedPart !== undefined && !['harvest', 'postharvest'].includes(activity.type)) return 'La parte recolectada corresponde a cosecha o poscosecha.'
  if (detail.harvestedPart && !Object.hasOwn(HARVEST_PARTS, detail.harvestedPart)) return 'Parte cosechada inválida.'
  if (detail.traditionalTemperature !== undefined && activity.type !== 'signage') return 'La cualidad tradicional corresponde a la señalética.'
  if (detail.traditionalTemperature && !['hot', 'cold', 'unknown'].includes(detail.traditionalTemperature)) return 'Clasificación tradicional inválida.'
  if (detail.postharvestStep !== undefined && activity.type !== 'postharvest') return 'La etapa de conservación corresponde a poscosecha.'
  if (detail.postharvestStep && !Object.hasOwn(POSTHARVEST_STEPS, detail.postharvestStep)) return 'Etapa de poscosecha inválida.'
  if (['sowing_ritual', 'gratitude_ritual', 'signage'].includes(activity.type) && !activity.notes.trim() && !activity.photoIds.length) return 'Documenta qué se hizo mediante una nota o fotografía real.'
  if (activity.type === 'postharvest') {
    const invalidPostharvest = validatePostharvest(activity, events)
    if (invalidPostharvest) return invalidPostharvest
  }
  if (detail.hoursWorked !== undefined && (!Number.isFinite(detail.hoursWorked) || detail.hoursWorked < 0.25 || detail.hoursWorked > 16)) {
    return 'Las horas trabajadas deben estar entre 0.25 y 16 horas por actividad.'
  }
  if (detail.ancestralPractice && detail.ancestralPractice.length > 300) {
    return 'El saber ancestral aplicado debe tener máximo 300 caracteres.'
  }
  for (const value of [detail.quantity, detail.heightCm]) if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1000000)) return 'Revisa las cantidades y medidas registradas.'
  if (detail.quantity !== undefined && detail.quantity === 0) return 'La cantidad debe ser mayor que cero.'
  if (detail.quantity !== undefined && (!detail.unit || !['L', 'kg', 'g', 'unidades'].includes(detail.unit))) return 'Indica la unidad de la cantidad.'
  if (detail.state !== undefined && !Object.hasOwn(PLANT_STATES, detail.state)) return 'Selecciona un estado documentado válido.'
  if (detail.growthStage !== undefined && !isGrowthStage(detail.growthStage)) return 'Selecciona una etapa de crecimiento válida.'
  if (detail.visualProfile !== undefined && (!isPlantVisualProfile(detail.visualProfile) || !activity.photoIds.length)) return 'El perfil visual necesita una fotografía de seguimiento válida.'
  if (activity.type === 'observation' && detail.growthStage !== undefined && detail.growthStage !== plant?.growthStage && !activity.photoIds.length) return 'Añade una foto real para documentar el cambio de etapa.'
  if ((detail.material?.length ?? 0) > 100 || (detail.method?.length ?? 0) > 100) return 'Describe el método o material en hasta 100 caracteres.'
  for (const value of [detail.batchCode, detail.storagePlace, detail.storageLabel, detail.sourceHarvestId]) {
    if (value !== undefined && (typeof value !== 'string' || value.length > 400)) return 'Los datos de poscosecha deben ser textos de hasta 400 caracteres.'
  }
  if (activity.type === 'observation' && !activity.notes.trim() && !activity.photoIds.length && detail.heightCm === undefined && detail.state === undefined && detail.growthStage === undefined) return 'Añade una observación, fotografía, medida o estado documentado.'
  if (activity.type === 'harvest' && !['partial', 'complete'].includes(detail.harvestMode ?? '')) return 'Indica si la cosecha fue parcial o completa.'
  if (detail.releasePlot && (activity.type !== 'harvest' || detail.harvestMode !== 'complete')) return 'Solo una cosecha completa permite liberar el espacio.'
  return null
}

export function activityAffectsPlot(activity: GardenActivity, plot: number) {
  return !activity.voidedAt && (activity.target.kind === 'garden' || activity.target.plot === plot)
}
