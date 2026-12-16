import {
  ExperienceError,
  normalizeExperienceCategory,
  normalizeExperienceVisibility,
  sanitizeExperienceText,
  validateExperienceInput,
} from '../domain/experience-rules'
import type {
  ExperienceRecord,
  ExperienceRepository,
  ExperienceStoragePort,
  UploadedPhotoBuffer,
} from './ports/experience.repository'

export interface ExperienceActor {
  userId: string
  role: string
}

function isMsp(role: string) {
  return role === 'ADMIN_MSP' || role === 'ADMIN_TECNICO'
}

function mapExperienceResponse(exp: ExperienceRecord) {
  return {
    id: exp.id,
    communityId: exp.communityId,
    authorId: exp.authorId,
    author: exp.author,
    title: exp.title,
    content: exp.content,
    category: exp.category,
    visibility: exp.visibility,
    createdAt: exp.createdAt,
    updatedAt: exp.updatedAt,
    // Las experiencias sociales NO otorgan Semillas de vida ni puntos agrícolas.
    awardsAgriculturalPoints: false,
    photos: exp.photos.map(p => ({
      id: p.id,
      mimeType: p.mimeType,
      fileSize: p.fileSize,
      caption: p.caption,
      createdAt: p.createdAt,
      authorizedUrl: `/api/communities/${exp.communityId}/experiences/${exp.id}/photos/${p.id}`,
    })),
  }
}

export function createExperienceService(repo: ExperienceRepository, storage: ExperienceStoragePort) {
  async function assertAccess(communityId: string, actor: ExperienceActor) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership && !isMsp(actor.role)) {
      throw new ExperienceError('FORBIDDEN', 'No perteneces a esta comunidad.', 403)
    }
    return { membership, isModerator: isMsp(actor.role) || membership?.roleInCommunity === 'RESPONSABLE' }
  }

  async function listExperiences(
    communityId: string,
    actor: ExperienceActor,
    query: { q?: string; category?: string; page?: number; limit?: number }
  ) {
    await assertAccess(communityId, actor)
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.min(40, Math.max(1, Number(query.limit) || 12))
    const { items, total } = await repo.listExperiences({
      communityId,
      q: query.q?.trim() || undefined,
      category: query.category?.trim().toUpperCase() || undefined,
      page,
      limit,
    })
    return {
      items: items.map(mapExperienceResponse),
      total,
      page,
      limit,
    }
  }

  async function getExperience(communityId: string, experienceId: string, actor: ExperienceActor) {
    await assertAccess(communityId, actor)
    const exp = await repo.findExperienceById(communityId, experienceId)
    if (!exp || exp.isDeleted) {
      throw new ExperienceError('NOT_FOUND', 'Experiencia no encontrada.', 404)
    }
    return mapExperienceResponse(exp)
  }

  async function createExperience(
    communityId: string,
    actor: ExperienceActor,
    input: {
      title?: unknown
      content?: unknown
      category?: unknown
      visibility?: unknown
      caption?: unknown
      files?: UploadedPhotoBuffer[]
    }
  ) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership) {
      throw new ExperienceError('FORBIDDEN', 'Solo integrantes activos pueden compartir experiencias.', 403)
    }
    const { title, content } = validateExperienceInput(input.title, input.content)
    const category = normalizeExperienceCategory(input.category)
    const visibility = normalizeExperienceVisibility(input.visibility)
    const caption = sanitizeExperienceText(input.caption)
    const files = (input.files ?? []).slice(0, 4)

    const savedFiles: Array<{ filePath: string; mimeType: string; fileSize: number; caption: string }> = []
    try {
      for (const file of files) {
        const stored = await storage.savePrivatePhoto(file)
        savedFiles.push({ ...stored, caption })
      }
      const created = await repo.createExperience({
        communityId,
        authorId: actor.userId,
        title,
        content,
        category,
        visibility,
        photos: savedFiles,
      })
      return mapExperienceResponse(created)
    } catch (err) {
      for (const f of savedFiles) {
        await storage.removePrivatePhoto(f.filePath).catch(() => {})
      }
      throw err
    }
  }

  async function updateExperience(
    communityId: string,
    experienceId: string,
    actor: ExperienceActor,
    input: { title?: unknown; content?: unknown; category?: unknown; visibility?: unknown }
  ) {
    await assertAccess(communityId, actor)
    const exp = await repo.findExperienceById(communityId, experienceId)
    if (!exp || exp.isDeleted) {
      throw new ExperienceError('NOT_FOUND', 'Experiencia no encontrada.', 404)
    }
    if (exp.authorId !== actor.userId) {
      throw new ExperienceError('FORBIDDEN', 'Solo el autor puede editar su experiencia.', 403)
    }
    const { title, content } = validateExperienceInput(input.title ?? exp.title, input.content ?? exp.content)
    const category = input.category ? normalizeExperienceCategory(input.category) : (exp.category as any)
    const visibility = input.visibility ? normalizeExperienceVisibility(input.visibility) : (exp.visibility as any)
    const updated = await repo.updateExperience(experienceId, { title, content, category, visibility })
    return mapExperienceResponse(updated)
  }

  async function deleteExperience(communityId: string, experienceId: string, actor: ExperienceActor) {
    const { isModerator } = await assertAccess(communityId, actor)
    const exp = await repo.findExperienceById(communityId, experienceId)
    if (!exp || exp.isDeleted) {
      throw new ExperienceError('NOT_FOUND', 'Experiencia no encontrada.', 404)
    }
    if (exp.authorId !== actor.userId && !isModerator) {
      throw new ExperienceError('FORBIDDEN', 'No tienes permisos para eliminar esta experiencia.', 403)
    }
    await repo.softDeleteExperience(experienceId, actor.userId)
  }

  async function getAuthorizedPhoto(
    communityId: string,
    experienceId: string,
    photoId: string,
    actor: ExperienceActor
  ) {
    await assertAccess(communityId, actor)
    const photo = await repo.findPhotoById(communityId, experienceId, photoId)
    if (!photo) {
      throw new ExperienceError('NOT_FOUND', 'Fotografía no encontrada.', 404)
    }
    const buffer = await storage.readPrivatePhoto(photo.filePath)
    return { buffer, mimeType: photo.mimeType }
  }

  return {
    listExperiences,
    getExperience,
    createExperience,
    updateExperience,
    deleteExperience,
    getAuthorizedPhoto,
  }
}
