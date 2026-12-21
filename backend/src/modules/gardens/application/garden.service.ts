// backend/src/modules/gardens/application/garden.service.ts
import type { GardenRepository, GardenPhotoStorage, UploadedPhoto } from './ports/garden.repository'

export interface CreateGardenInput {
  name: string
  kind: string
  areaM2: number
  province: string
  provinceCode: string
  canton: string
  cantonCode: string | null
  parish: string
  parishCode: string | null
  reference: string
  latitude: number | null
  longitude: number | null
  irrigationAvailability: string
  soilType: string | null
  characteristics?: string | null
  communityId: string | null
  createdById: string
  file?: UploadedPhoto
  removePhoto?: boolean
}

export function createGardenService(repository: GardenRepository, photos: GardenPhotoStorage, isCommunityResponsable: (communityId: string, userId: string) => Promise<boolean>) {
async function requireTargetCommunity(communityId: string | null | undefined, userId: string) {
  if (communityId && !await isCommunityResponsable(communityId, userId)) {
    throw Object.assign(new Error('Solo el Responsable puede registrar o vincular un huerto en esta comunidad.'), { code: 'FORBIDDEN' })
  }
}

async function requireGardenEditor(garden: { createdById: string; communityId: string | null }, userId: string) {
  if (garden.createdById !== userId && !(garden.communityId && await isCommunityResponsable(garden.communityId, userId))) {
    throw Object.assign(new Error('Solo el Responsable o creador del huerto puede modificar su configuración.'), { code: 'FORBIDDEN' })
  }
}

async function createGarden(input: CreateGardenInput) {
  await requireTargetCommunity(input.communityId, input.createdById)
  // Si se especifica comunidad, buscar primero si la comunidad ya tiene un huerto
  let existingGarden = null
  if (input.communityId) {
    existingGarden = await repository.findLatestByCommunity(input.communityId)
  }

  // Si no se encontró por comunidad, buscar si el usuario ya creó un huerto
  if (!existingGarden) {
    existingGarden = await repository.findLatestByCreator(input.createdById)
  }

  if (existingGarden) {
    await requireGardenEditor(existingGarden, input.createdById)
    return photos.withPhoto( input.file, input.removePhoto, existingGarden.photoUrl, photoUrl => repository.update(existingGarden.id, {
        name: input.name,
        kind: input.kind,
        areaM2: input.areaM2,
        province: input.province,
        provinceCode: input.provinceCode,
        canton: input.canton,
        cantonCode: input.cantonCode,
        parish: input.parish,
        parishCode: input.parishCode,
        reference: input.reference,
        latitude: input.latitude,
        longitude: input.longitude,
        irrigationAvailability: input.irrigationAvailability,
        soilType: input.soilType,
        characteristics: input.characteristics !== undefined ? input.characteristics : existingGarden.characteristics,
        communityId: input.communityId ?? existingGarden.communityId,
        photoUrl,
    }))
  }

  return photos.withPhoto( input.file, false, null, photoUrl => repository.create({
      name: input.name,
      kind: input.kind,
      areaM2: input.areaM2,
      province: input.province,
      provinceCode: input.provinceCode,
      canton: input.canton,
      cantonCode: input.cantonCode,
      parish: input.parish,
      parishCode: input.parishCode,
      reference: input.reference,
      latitude: input.latitude,
      longitude: input.longitude,
      irrigationAvailability: input.irrigationAvailability,
      soilType: input.soilType,
      characteristics: input.characteristics ?? null,
      communityId: input.communityId,
      createdById: input.createdById,
      photoUrl,
  }))
}

/**
 * Devuelve únicamente los huertos que:
 *   - Fueron creados por el usuario (createdById === userId), O
 *   - Pertenecen a una comunidad donde el usuario es miembro ACCEPTED.
 * Si se pasa communityId filtra adicionalmente por esa comunidad.
 */
async function listGardens(userId: string, communityId?: string) {
  return repository.listAccessible(userId, communityId)
}

async function getGardenById(id: string) {
  return repository.getDetails(id)
}

function parseFences(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as { fences?: unknown }
    return Array.isArray(parsed?.fences) ? parsed.fences.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

/**
 * Devuelve un resumen público y sin datos personales de los huertos registrados
 * para el Mapa del Ecuador. Las coordenadas se redondean (~110 m) para proteger la privacidad.
 */
async function listGardensForMap(filters: { province?: string; kind?: string; limit?: number } = {}) {
  const rows = repository.listForPublicMap ? await repository.listForPublicMap(filters) : []
  const provinceTotals: Record<string, number> = {}
  const items = rows.map(row => {
    const prov = row.province || 'Sin provincia'
    provinceTotals[prov] = (provinceTotals[prov] ?? 0) + 1
    const hasCoordinates =
      typeof row.latitude === 'number' &&
      typeof row.longitude === 'number' &&
      Number.isFinite(row.latitude) &&
      Number.isFinite(row.longitude) &&
      row.latitude >= -5.5 &&
      row.latitude <= 1.9 &&
      row.longitude >= -92.6 &&
      row.longitude <= -74.6
    const speciesNames = [...new Set(row.plants.map(p => p.species?.name).filter((n): n is string => Boolean(n)))].slice(0, 4)
    return {
      id: row.id,
      name: row.name,
      kind: row.kind,
      areaM2: row.areaM2,
      province: prov,
      provinceCode: row.provinceCode,
      canton: row.canton,
      hasCoordinates,
      latitude: hasCoordinates ? Math.round((row.latitude as number) * 1000) / 1000 : null,
      longitude: hasCoordinates ? Math.round((row.longitude as number) * 1000) / 1000 : null,
      fences: parseFences(row.characteristics),
      communityName: row.community?.name ?? 'Huerto comunitario',
      reviewStatus: row.reviewStatus ?? 'PENDING',
      communityStatus: row.community?.status ?? null,
      plantsCount: row.plants.length,
      speciesNames,
    }
  })
  return { total: items.length, provinceTotals, gardens: items }
}

async function updateGarden(id: string, userId: string, data: Partial<Omit<CreateGardenInput, 'createdById'>>) {
  const garden = await repository.findById(id)
  if (!garden) throw new Error('Huerto no encontrado')

  await requireGardenEditor(garden, userId)
  if (data.communityId !== garden.communityId) await requireTargetCommunity(data.communityId, userId)
  const { file, removePhoto, ...fields } = data
  return photos.withPhoto( file, removePhoto, garden.photoUrl, photoUrl =>
    repository.update(id, { ...fields, photoUrl }))
}

return { createGarden, listGardens, getGardenById, updateGarden, listGardensForMap }
}
