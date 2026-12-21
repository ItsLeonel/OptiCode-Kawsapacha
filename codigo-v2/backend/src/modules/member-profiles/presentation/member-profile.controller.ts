import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { fail, ok } from '../../../shared/utils/response'
import { MemberProfileError } from '../domain/profile-rules'
import { memberProfileService } from '../member-profile.module'

function handleProfileError(res: Response, err: unknown, fallback: string) {
  if (err instanceof MemberProfileError) {
    fail(res, err.code, err.message, err.statusCode)
    return
  }
  const message = err instanceof Error ? err.message : fallback
  fail(res, 'INTERNAL_ERROR', message || fallback, 500)
}

export async function getMemberProfile(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const targetUserId = String(req.params['userId'] ?? req.user.userId)
    const data = await memberProfileService.getMemberProfile(communityId, targetUserId, req.user)
    ok(res, data, 'Perfil de integrante comunitario.')
  } catch (err) {
    handleProfileError(res, err, 'Error al cargar perfil de integrante.')
  }
}

export async function declareOrRequestTalent(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const talent = await memberProfileService.declareOrRequestTalent(communityId, req.user, {
      ...(req.body ?? {}),
      file: req.file
        ? { buffer: req.file.buffer, mimetype: req.file.mimetype, size: req.file.size }
        : undefined,
    })
    ok(res, { talent }, 'Talento registrado exitosamente.', 201)
  } catch (err) {
    handleProfileError(res, err, 'Error al registrar talento.')
  }
}

export async function getTalentEvidence(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const talentId = String(req.params['talentId'] ?? '')
    const { buffer, mimeType } = await memberProfileService.getTalentEvidence(
      communityId,
      talentId,
      req.user
    )
    res.setHeader('Content-Type', mimeType)
    res.setHeader('Cache-Control', 'private, max-age=300')
    res.send(buffer)
  } catch (err) {
    handleProfileError(res, err, 'Error al descargar evidencia.')
  }
}

export async function listMspTalents(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : undefined
    const talents = await memberProfileService.listTalentsForMsp(req.user, status)
    ok(res, { talents }, 'Bandeja MSP de certificación de talentos.')
  } catch (err) {
    handleProfileError(res, err, 'Error al listar solicitudes de talentos.')
  }
}

export async function reviewTalentMsp(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const talentId = String(req.params['talentId'] ?? '')
    const talent = await memberProfileService.reviewTalentMsp(talentId, req.user, req.body ?? {})
    ok(res, { talent }, 'Decisión de certificación registrada.')
  } catch (err) {
    handleProfileError(res, err, 'Error al revisar talento.')
  }
}
