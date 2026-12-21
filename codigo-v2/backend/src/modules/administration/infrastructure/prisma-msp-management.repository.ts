import { prisma } from '../../../infrastructure/database/prisma'
import { ManagementError, gardenDecision, speciesFields } from '../domain/msp-management'

const missingGarden = () => new ManagementError('Huerto no encontrado.', 404)
const missingSpecies = () => new ManagementError('La especie no existe o ya se retiró.', 404)

export async function listGardensForReview(search: string, status: string, page: number) {
  const where = {
    ...(status ? { reviewStatus: status } : {}),
    ...(search ? { OR: [
      { name: { contains: search } }, { province: { contains: search } },
      { community: { name: { contains: search } } },
    ] } : {}),
  }
  const limit = 20
  const [total, gardens] = await prisma.$transaction([
    prisma.realGarden.count({ where }),
    prisma.realGarden.findMany({
      where, take: limit, skip: (page - 1) * limit, orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      include: {
        community: { select: { name: true } }, createdBy: { select: { name: true } },
        _count: { select: { plants: true, activities: true } },
      },
    }),
  ])
  const reviewers = await prisma.user.findMany({
    where: { id: { in: gardens.flatMap(g => g.reviewedById ? [g.reviewedById] : []) } },
    select: { id: true, name: true },
  })
  return {
    gardens: gardens.map(g => ({ ...g, reviewer: reviewers.find(user => user.id === g.reviewedById)?.name })),
    total, page, limit,
  }
}

export function decideGarden(id: string, actorId: string, decision: ReturnType<typeof gardenDecision>) {
  const { action, reason, expected } = decision
  return prisma.$transaction(async tx => {
    const garden = await tx.realGarden.findUnique({ where: { id } })
    if (!garden) throw missingGarden()
    if (expected && expected.getTime() !== garden.updatedAt.getTime()) {
      throw new ManagementError('El huerto cambió. Actualiza la lista y revisa la ficha nueva.', 409)
    }
    if (garden.reviewStatus === action) {
      throw new ManagementError('El huerto ya tiene esa decisión.', 409)
    }
    const updated = await tx.realGarden.update({
      where: { id }, data: {
        reviewStatus: action, reviewedById: actorId, reviewedAt: new Date(), reviewReason: reason || null,
      },
    })
    await tx.auditLog.create({ data: {
      actorId, action: 'REVIEW_GARDEN', targetResource: 'garden', targetId: id,
      details: JSON.stringify({ previous: garden.reviewStatus, action, reason }),
    } })
    const title = action === 'APPROVED' ? 'Huerto aprobado por el MSP' : 'Huerto rechazado por el MSP'
    await tx.notification.create({ data: {
      userId: garden.createdById, type: 'GARDEN_' + action, resourceId: id, title,
      message: '«' + garden.name + '». ' + (reason || 'El MSP verificó la ficha del huerto.'),
    } })
    return { garden: updated }
  })
}

export function saveSpecies(id: string | undefined, actorId: string, input: Record<string, unknown>) {
  return prisma.$transaction(async tx => {
    const existing = id ? await tx.medicinalCatalog.findUnique({ where: { id, retiredAt: null } }) : null
    if (id && !existing) throw missingSpecies()
    // Una edición parcial preserva los datos botánicos no modificados y el archivo fotográfico.
    const fields = speciesFields(existing ? { ...existing, regions: JSON.parse(existing.regions), ...input } : input)
    const canonical = (s: string) => s.trim().replace(/\s+/g, ' ').normalize('NFC').toLowerCase()
    const latin = canonical(fields.latinName)
    const others = await tx.medicinalCatalog.findMany({
      where: { retiredAt: null, ...(id ? { id: { not: id } } : {}) }, select: { latinName: true },
    })
    if (others.some(item => canonical(item.latinName) === latin)) {
      throw new ManagementError('Ya existe una ficha activa con ese nombre científico.', 409, 'latinName')
    }
    const data = { ...fields, managedAt: new Date() }
    const saved = id
      ? await tx.medicinalCatalog.update({ where: { id }, data })
      : await tx.medicinalCatalog.create({ data: { ...data, icon: '🌿' } })
    await tx.auditLog.create({ data: {
      actorId, action: id ? 'UPDATE_SPECIES' : 'CREATE_SPECIES', targetResource: 'species', targetId: saved.id,
      details: JSON.stringify({ name: saved.name, latinName: saved.latinName }),
    } })
    return { id: saved.id, name: saved.name }
  })
}

export function retireSpecies(id: string, actorId: string) {
  return prisma.$transaction(async tx => {
    const retiredAt = new Date()
    const row = await tx.medicinalCatalog.updateMany({ where: { id, retiredAt: null }, data: { retiredAt, managedAt: retiredAt } })
    if (!row.count) throw missingSpecies()
    await tx.auditLog.create({ data: { actorId, action: 'RETIRE_SPECIES', targetResource: 'species', targetId: id } })
    return { id }
  })
}
