import { Router, type Request, type Response } from 'express'
import { listGardensForMap } from '../garden.module'
import { ok, fail } from '../../../shared/utils/response'

const ALLOWED_KINDS = ['ground', 'pots', 'vertical', 'hanging']

async function listMap(req: Request, res: Response): Promise<void> {
  try {
    const province = typeof req.query['province'] === 'string' && req.query['province'].trim()
      ? req.query['province'].trim()
      : undefined
    const kindRaw = typeof req.query['kind'] === 'string' ? req.query['kind'].trim().toLowerCase() : ''
    const kind = ALLOWED_KINDS.includes(kindRaw) ? kindRaw : undefined
    const limitRaw = req.query['limit'] !== undefined ? Number(req.query['limit']) : undefined
    const limit = Number.isFinite(limitRaw) ? Math.min(500, Math.max(1, Math.floor(limitRaw as number))) : 200

    const result = await listGardensForMap({ province, kind, limit })
    ok(res, result, 'Huertos del mapa nacional obtenidos correctamente.')
  } catch {
    fail(res, 'INTERNAL_ERROR', 'No se pudo cargar el mapa nacional de huertos. Inténtalo nuevamente.', 500)
  }
}

/** Endpoint público de solo lectura con ubicación aproximada/provincial y sin datos personales. */
export const gardenMapRouter = Router()
gardenMapRouter.get('/', listMap)
