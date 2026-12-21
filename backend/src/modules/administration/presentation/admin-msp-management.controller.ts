import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { ok, fail } from '../../../shared/utils/response'
import { ManagementError, gardenDecision } from '../domain/msp-management'
import { listGardensForReview, decideGarden, saveSpecies, retireSpecies } from '../admin-msp-management.module'

function handle(run: (req: AuthRequest, userId: string) => Promise<unknown>, status = 200) {
  return async (req: AuthRequest, res: Response) => {
    if (!req.user) return fail(res, 'UNAUTHORIZED', 'Inicia sesión.', 401)
    try {
      ok(res, await run(req, req.user.userId), 'Operación completada.', status)
    } catch (err) {
      if (err instanceof ManagementError) {
        const code = err.status === 404 ? 'NOT_FOUND' : err.status === 409 ? 'CONFLICT' : 'VALIDATION_ERROR'
        return fail(res, code, err.message, err.status, err.field ? { [err.field]: err.message } : undefined)
      }
      fail(res, 'INTERNAL_ERROR', 'No se pudo completar la operación. Vuelve a intentarlo.', 500)
    }
  }
}

export const listGardens = handle(req => {
  const status = String(req.query.status ?? '')
  if (!['', 'PENDING', 'APPROVED', 'REJECTED'].includes(status)) throw new ManagementError('Estado de revisión desconocido.')
  const page = Number(req.query.page ?? 1)
  if (!Number.isInteger(page) || page < 1 || page > 100000) throw new ManagementError('Página inválida.')
  return listGardensForReview(String(req.query.search ?? '').trim().slice(0, 100), status, page)
})
export const reviewGarden = handle((req, actor) => decideGarden(String(req.params.id), actor, gardenDecision(req.body ?? {})))
export const createSpecies = handle((req, actor) => saveSpecies(undefined, actor, req.body ?? {}), 201)
export const editSpecies = handle((req, actor) => saveSpecies(String(req.params.id), actor, req.body ?? {}))
export const deleteSpecies = handle((req, actor) => retireSpecies(String(req.params.id), actor))
