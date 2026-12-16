import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { fail, ok } from '../../../shared/utils/response'
import { ForumError } from '../domain/forum-rules'
import { forumService } from '../forum.module'

function handleForumError(res: Response, err: unknown, fallback: string) {
  if (err instanceof ForumError) {
    fail(res, err.code, err.message, err.statusCode)
    return
  }
  const message = err instanceof Error ? err.message : fallback
  fail(res, 'INTERNAL_ERROR', message || fallback, 500)
}

export async function listThreads(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const data = await forumService.listThreads(communityId, req.user, {
      q: typeof req.query['q'] === 'string' ? req.query['q'] : undefined,
      category: typeof req.query['category'] === 'string' ? req.query['category'] : undefined,
      status: typeof req.query['status'] === 'string' ? req.query['status'] : undefined,
      page: Number(req.query['page']) || 1,
      limit: Number(req.query['limit']) || 20,
    })
    ok(res, data, 'Temas del foro comunitario.')
  } catch (err) {
    handleForumError(res, err, 'Error al listar temas del foro.')
  }
}

export async function createThread(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const thread = await forumService.createThread(communityId, req.user, req.body ?? {})
    ok(res, { thread }, 'Tema publicado en el foro.', 201)
  } catch (err) {
    handleForumError(res, err, 'Error al publicar tema en el foro.')
  }
}

export async function getThreadDetail(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const threadId = String(req.params['threadId'] ?? '')
    const data = await forumService.getThreadDetail(communityId, threadId, req.user, {
      page: Number(req.query['page']) || 1,
      limit: Number(req.query['limit']) || 30,
    })
    ok(res, data, 'Detalle de conversación del foro.')
  } catch (err) {
    handleForumError(res, err, 'Error al obtener tema del foro.')
  }
}

export async function updateThread(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const threadId = String(req.params['threadId'] ?? '')
    const thread = await forumService.updateThread(communityId, threadId, req.user, req.body ?? {})
    ok(res, { thread }, 'Tema actualizado.')
  } catch (err) {
    handleForumError(res, err, 'Error al actualizar tema.')
  }
}

export async function moderateThread(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const threadId = String(req.params['threadId'] ?? '')
    const thread = await forumService.moderateThread(communityId, threadId, req.user, req.body ?? {})
    ok(res, { thread }, 'Estado de moderación actualizado.')
  } catch (err) {
    handleForumError(res, err, 'Error al moderar tema.')
  }
}

export async function deleteThread(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const threadId = String(req.params['threadId'] ?? '')
    await forumService.deleteThread(communityId, threadId, req.user)
    ok(res, {}, 'Tema eliminado lógicamente.')
  } catch (err) {
    handleForumError(res, err, 'Error al eliminar tema.')
  }
}

export async function createReply(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const threadId = String(req.params['threadId'] ?? '')
    const reply = await forumService.createReply(communityId, threadId, req.user, req.body ?? {})
    ok(res, { reply }, 'Respuesta publicada.', 201)
  } catch (err) {
    handleForumError(res, err, 'Error al publicar respuesta.')
  }
}

export async function updateReply(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const replyId = String(req.params['replyId'] ?? '')
    const reply = await forumService.updateReply(communityId, replyId, req.user, req.body ?? {})
    ok(res, { reply }, 'Respuesta actualizada.')
  } catch (err) {
    handleForumError(res, err, 'Error al actualizar respuesta.')
  }
}

export async function deleteReply(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const replyId = String(req.params['replyId'] ?? '')
    await forumService.deleteReply(communityId, replyId, req.user)
    ok(res, {}, 'Respuesta eliminada.')
  } catch (err) {
    handleForumError(res, err, 'Error al eliminar respuesta.')
  }
}

export async function createReport(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const report = await forumService.createReport(communityId, req.user, req.body ?? {})
    ok(res, { report }, 'Reporte registrado para revisión.', 201)
  } catch (err) {
    handleForumError(res, err, 'Error al registrar reporte.')
  }
}

export async function listCommunityReports(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : undefined
    const reports = await forumService.listCommunityReports(communityId, req.user, status)
    ok(res, { reports }, 'Reportes del foro comunitario.')
  } catch (err) {
    handleForumError(res, err, 'Error al listar reportes del foro.')
  }
}

export async function resolveCommunityReport(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const reportId = String(req.params['reportId'] ?? '')
    const report = await forumService.resolveReport(reportId, req.user, {
      ...(req.body ?? {}),
      expectedCommunityId: communityId,
    })
    ok(res, { report }, 'Reporte resuelto y auditado.')
  } catch (err) {
    handleForumError(res, err, 'Error al resolver reporte.')
  }
}

export async function listMspReports(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : undefined
    const reports = await forumService.listMspReports(req.user, status)
    ok(res, { reports }, 'Bandeja MSP de reportes del foro.')
  } catch (err) {
    handleForumError(res, err, 'Error al consultar bandeja MSP de reportes.')
  }
}

export async function resolveMspReport(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const reportId = String(req.params['reportId'] ?? '')
    const report = await forumService.resolveReport(reportId, req.user, req.body ?? {})
    ok(res, { report }, 'Reporte resuelto por MSP.')
  } catch (err) {
    handleForumError(res, err, 'Error al resolver reporte MSP.')
  }
}
