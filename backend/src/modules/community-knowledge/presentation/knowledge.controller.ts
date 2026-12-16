import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { fail, ok } from '../../../shared/utils/response'
import { KnowledgeError } from '../domain/knowledge-rules'
import { knowledgeService } from '../knowledge.module'

function handleKnowledgeError(res: Response, err: unknown, fallback: string) {
  if (err instanceof KnowledgeError) {
    fail(res, err.code, err.message, err.statusCode)
    return
  }
  const message = err instanceof Error ? err.message : fallback
  fail(res, 'INTERNAL_ERROR', message || fallback, 500)
}

export async function listKnowledge(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const data = await knowledgeService.listKnowledge(communityId, req.user, {
      q: typeof req.query['q'] === 'string' ? req.query['q'] : undefined,
      category: typeof req.query['category'] === 'string' ? req.query['category'] : undefined,
      reviewStatus: typeof req.query['reviewStatus'] === 'string' ? req.query['reviewStatus'] : undefined,
    })
    ok(res, data, 'Saberes y recursos educativos.')
  } catch (err) {
    handleKnowledgeError(res, err, 'Error al listar saberes.')
  }
}

export async function proposeKnowledge(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const entry = await knowledgeService.proposeKnowledge(communityId, req.user, req.body ?? {})
    ok(res, { entry }, 'Saber comunitario registrado.', 201)
  } catch (err) {
    handleKnowledgeError(res, err, 'Error al proponer saber.')
  }
}

export async function updateKnowledge(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const knowledgeId = String(req.params['knowledgeId'] ?? '')
    const entry = await knowledgeService.updateKnowledge(communityId, knowledgeId, req.user, req.body ?? {})
    ok(res, { entry }, 'Saber actualizado.')
  } catch (err) {
    handleKnowledgeError(res, err, 'Error al actualizar saber.')
  }
}

export async function deleteKnowledge(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const knowledgeId = String(req.params['knowledgeId'] ?? '')
    await knowledgeService.deleteKnowledge(communityId, knowledgeId, req.user)
    ok(res, {}, 'Saber eliminado.')
  } catch (err) {
    handleKnowledgeError(res, err, 'Error al eliminar saber.')
  }
}

export async function listMspKnowledgeProposals(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : undefined
    const proposals = await knowledgeService.listProposalsForMsp(req.user, status)
    ok(res, { proposals }, 'Propuestas de saberes para revisión MSP.')
  } catch (err) {
    handleKnowledgeError(res, err, 'Error al listar propuestas de saberes.')
  }
}

export async function reviewKnowledgeMsp(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const knowledgeId = String(req.params['knowledgeId'] ?? '')
    const entry = await knowledgeService.reviewKnowledgeMsp(knowledgeId, req.user, req.body ?? {})
    ok(res, { entry }, 'Revisión MSP registrada.')
  } catch (err) {
    handleKnowledgeError(res, err, 'Error al revisar saber comunitario.')
  }
}
