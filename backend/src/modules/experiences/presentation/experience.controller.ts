import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { fail, ok } from '../../../shared/utils/response'
import { ExperienceError } from '../domain/experience-rules'
import { experienceService } from '../experience.module'

function handleExperienceError(res: Response, err: unknown, fallback: string) {
  if (err instanceof ExperienceError) {
    fail(res, err.code, err.message, err.statusCode)
    return
  }
  const message = err instanceof Error ? err.message : fallback
  fail(res, 'INTERNAL_ERROR', message || fallback, 500)
}

export async function listExperiences(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const data = await experienceService.listExperiences(communityId, req.user, {
      q: typeof req.query['q'] === 'string' ? req.query['q'] : undefined,
      category: typeof req.query['category'] === 'string' ? req.query['category'] : undefined,
      page: Number(req.query['page']) || 1,
      limit: Number(req.query['limit']) || 12,
    })
    ok(res, data, 'Experiencias de la comunidad.')
  } catch (err) {
    handleExperienceError(res, err, 'Error al listar experiencias.')
  }
}

export async function getExperience(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const expId = String(req.params['expId'] ?? '')
    const experience = await experienceService.getExperience(communityId, expId, req.user)
    ok(res, { experience }, 'Detalle de experiencia.')
  } catch (err) {
    handleExperienceError(res, err, 'Error al obtener experiencia.')
  }
}

export async function createExperience(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const rawFiles = (req.files as Express.Multer.File[] | undefined) ?? (req.file ? [req.file] : [])
    const experience = await experienceService.createExperience(communityId, req.user, {
      ...(req.body ?? {}),
      files: rawFiles.map(f => ({ buffer: f.buffer, mimetype: f.mimetype, size: f.size })),
    })
    ok(res, { experience }, 'Experiencia compartida exitosamente.', 201)
  } catch (err) {
    handleExperienceError(res, err, 'Error al compartir experiencia.')
  }
}

export async function updateExperience(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const expId = String(req.params['expId'] ?? '')
    const experience = await experienceService.updateExperience(communityId, expId, req.user, req.body ?? {})
    ok(res, { experience }, 'Experiencia actualizada.')
  } catch (err) {
    handleExperienceError(res, err, 'Error al actualizar experiencia.')
  }
}

export async function deleteExperience(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const expId = String(req.params['expId'] ?? '')
    await experienceService.deleteExperience(communityId, expId, req.user)
    ok(res, {}, 'Experiencia eliminada.')
  } catch (err) {
    handleExperienceError(res, err, 'Error al eliminar experiencia.')
  }
}

export async function getExperiencePhoto(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const expId = String(req.params['expId'] ?? '')
    const photoId = String(req.params['photoId'] ?? '')
    const { buffer, mimeType } = await experienceService.getAuthorizedPhoto(
      communityId,
      expId,
      photoId,
      req.user
    )
    res.setHeader('Content-Type', mimeType)
    res.setHeader('Cache-Control', 'private, max-age=300')
    res.send(buffer)
  } catch (err) {
    handleExperienceError(res, err, 'Error al obtener fotografía.')
  }
}
