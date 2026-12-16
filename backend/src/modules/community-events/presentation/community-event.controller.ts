import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { fail, ok } from '../../../shared/utils/response'
import { CommunityEventError } from '../domain/community-event-rules'
import { communityEventService } from '../community-event.module'

function handleEventError(res: Response, err: unknown, fallback: string) {
  if (err instanceof CommunityEventError) {
    fail(res, err.code, err.message, err.statusCode)
    return
  }
  const message = err instanceof Error ? err.message : fallback
  fail(res, 'INTERNAL_ERROR', message || fallback, 500)
}

export async function listEvents(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const data = await communityEventService.listEvents(communityId, req.user, {
      status: typeof req.query['status'] === 'string' ? req.query['status'] : undefined,
      scope: typeof req.query['scope'] === 'string' ? req.query['scope'] : undefined,
      province: typeof req.query['province'] === 'string' ? req.query['province'] : undefined,
      includePast: req.query['includePast'] === 'true',
    })
    ok(res, data, 'Agenda de eventos y mingas.')
  } catch (err) {
    handleEventError(res, err, 'Error al listar eventos.')
  }
}

export async function createEvent(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const event = await communityEventService.createLocalEvent(communityId, req.user, req.body ?? {})
    ok(res, { event }, 'Evento comunitario programado.', 201)
  } catch (err) {
    handleEventError(res, err, 'Error al programar evento.')
  }
}

export async function updateEvent(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const eventId = String(req.params['eventId'] ?? '')
    const event = await communityEventService.updateLocalEvent(communityId, eventId, req.user, req.body ?? {})
    ok(res, { event }, 'Evento actualizado.')
  } catch (err) {
    handleEventError(res, err, 'Error al actualizar evento.')
  }
}

export async function cancelEvent(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const eventId = String(req.params['eventId'] ?? '')
    const event = await communityEventService.cancelLocalEvent(
      communityId,
      eventId,
      req.user,
      (req.body as any)?.reason
    )
    ok(res, { event }, 'Evento cancelado.')
  } catch (err) {
    handleEventError(res, err, 'Error al cancelar evento.')
  }
}

export async function toggleEventInterest(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  try {
    const communityId = String(req.params['id'] ?? '')
    const eventId = String(req.params['eventId'] ?? '')
    const result = await communityEventService.toggleInterest(communityId, eventId, req.user)
    ok(res, result, result.interested ? 'Participación registrada.' : 'Participación retirada.')
  } catch (err) {
    handleEventError(res, err, 'Error al actualizar participación.')
  }
}
