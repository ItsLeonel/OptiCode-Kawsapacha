import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { fail, ok } from '../../../shared/utils/response'
import { communityRankingService } from '../ranking.module'

export async function getRanking(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const data = await communityRankingService.getRanking({
      scope: typeof req.query['scope'] === 'string' ? req.query['scope'] : undefined,
      province: typeof req.query['province'] === 'string' ? req.query['province'] : undefined,
      mode: typeof req.query['mode'] === 'string' ? req.query['mode'] : undefined,
      highlightCommunityId:
        typeof req.query['communityId'] === 'string' ? req.query['communityId'] : undefined,
      page: Number(req.query['page']) || 1,
      limit: Number(req.query['limit']) || 20,
    })
    ok(res, data, 'Ranking de comunidades.')
  } catch (err) {
    fail(res, 'INTERNAL_ERROR', err instanceof Error ? err.message : 'Error al calcular ranking.', 500)
  }
}
