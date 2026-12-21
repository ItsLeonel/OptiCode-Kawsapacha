import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { fail, ok } from '../../../shared/utils/response'
import { CommunityFeedError } from '../domain/feed-types'
import { communityFeedService } from '../feed.module'

function handleError(res: Response, err: unknown, fallback: string) {
  if (err instanceof CommunityFeedError) {
    fail(res, err.code, err.message, err.statusCode)
    return
  }
  fail(res, 'INTERNAL_ERROR', err instanceof Error ? err.message : fallback, 500)
}

export async function getFeed(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const data = await communityFeedService.getCommunityFeed(communityId, req.user, {
      type: typeof req.query['type'] === 'string' ? req.query['type'] : undefined,
      page: Number(req.query['page']) || 1,
      limit: Number(req.query['limit']) || 15,
    })
    ok(res, data, 'Muro de novedades de la comunidad.')
  } catch (err) {
    handleError(res, err, 'Error al cargar novedades.')
  }
}

export async function getDirectory(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const data = await communityFeedService.listDirectory(req.user, {
      q: typeof req.query['q'] === 'string' ? req.query['q'] : undefined,
      province: typeof req.query['province'] === 'string' ? req.query['province'] : undefined,
      type: typeof req.query['type'] === 'string' ? req.query['type'] : undefined,
      page: Number(req.query['page']) || 1,
      limit: Number(req.query['limit']) || 20,
    })
    ok(res, data, 'Directorio de comunidades.')
  } catch (err) {
    handleError(res, err, 'Error al consultar directorio de comunidades.')
  }
}

export async function getSharedGardens(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const data = await communityFeedService.listSharedGardens(communityId, req.user)
    ok(res, data, 'Huertos compartidos autorizados.')
  } catch (err) {
    handleError(res, err, 'Error al cargar huertos compartidos.')
  }
}
