import {
  CommunityEventError,
  computeEffectiveEventStatus,
  sanitizeEventText,
  validateCommunityEventInput,
} from '../domain/community-event-rules'
import type {
  CommunityEventNotificationPort,
  CommunityEventRepository,
} from './ports/community-event.repository'

export interface EventActor {
  userId: string
  role: string
}

function isMsp(role: string) {
  return role === 'ADMIN_MSP' || role === 'ADMIN_TECNICO'
}

export function createCommunityEventService(
  repo: CommunityEventRepository,
  notifications: CommunityEventNotificationPort
) {
  async function assertAccess(communityId: string, actor: EventActor) {
    const ctx = await repo.getCommunityContext(communityId, actor.userId)
    if (!ctx) throw new CommunityEventError('NOT_FOUND', 'Comunidad no encontrada.', 404)
    if (!ctx.membershipRole && !isMsp(actor.role)) {
      throw new CommunityEventError('FORBIDDEN', 'No perteneces a esta comunidad.', 403)
    }
    return {
      ...ctx,
      canManageLocal: ctx.membershipRole === 'RESPONSABLE',
    }
  }

  async function listEvents(
    communityId: string,
    actor: EventActor,
    filters: { status?: string; scope?: string; province?: string; includePast?: boolean }
  ) {
    const ctx = await assertAccess(communityId, actor)
    const [localRows, mspRows] = await Promise.all([
      repo.listLocalEvents(communityId, actor.userId),
      repo.listInstitutionalEventsForProvince(ctx.communityProvince),
    ])

    const localMapped = localRows.map(ev => ({
      id: ev.id,
      origin: 'COMMUNITY' as const,
      scope: 'LOCAL',
      communityId: ev.communityId,
      title: ev.title,
      description: ev.description,
      startsAt: ev.startsAt.toISOString(),
      endsAt: ev.endsAt ? ev.endsAt.toISOString() : null,
      timezone: ev.timezone,
      province: ev.province,
      canton: ev.canton,
      approximatePlace: ev.approximatePlace,
      status: computeEffectiveEventStatus(ev.status, ev.startsAt, ev.endsAt),
      cancelledReason: ev.cancelledReason,
      organizerName: ev.createdBy.name,
      interestCount: ev.interestCount,
      userInterested: ev.userInterested,
      createdAt: ev.createdAt.toISOString(),
    }))

    const mspMapped = mspRows.map(ev => {
      const parsedDate = new Date(ev.date)
      const validDate = Number.isNaN(parsedDate.getTime()) ? ev.createdAt : parsedDate
      return {
        id: ev.id,
        origin: 'MSP' as const,
        scope: ev.scope,
        communityId: null,
        title: ev.name,
        description: ev.description,
        startsAt: validDate.toISOString(),
        endsAt: null,
        timezone: 'America/Guayaquil',
        province: ev.province,
        canton: ev.canton,
        approximatePlace: ev.canton ? `${ev.canton}, ${ev.province}` : ev.province,
        status: computeEffectiveEventStatus('SCHEDULED', validDate, null),
        cancelledReason: null,
        organizerName: 'Ministerio de Salud Pública (MSP)',
        interestCount: 0,
        userInterested: false,
        createdAt: ev.createdAt.toISOString(),
      }
    })

    let combined = [...localMapped, ...mspMapped]

    if (filters.scope) {
      const s = filters.scope.trim().toUpperCase()
      if (s === 'LOCAL') combined = combined.filter(e => e.origin === 'COMMUNITY')
      else if (s === 'MSP') combined = combined.filter(e => e.origin === 'MSP')
      else combined = combined.filter(e => e.scope === s)
    }
    if (filters.province) {
      const p = filters.province.trim().toLowerCase()
      combined = combined.filter(e => e.province.toLowerCase().includes(p))
    }
    if (filters.status) {
      const st = filters.status.trim().toUpperCase()
      combined = combined.filter(e => e.status === st)
    } else if (!filters.includePast) {
      combined = combined.filter(e => e.status !== 'FINISHED')
    }

    combined.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())

    return {
      events: combined,
      canManageLocal: ctx.canManageLocal,
    }
  }

  async function createLocalEvent(communityId: string, actor: EventActor, body: Record<string, unknown>) {
    const ctx = await assertAccess(communityId, actor)
    if (!ctx.canManageLocal) {
      throw new CommunityEventError('FORBIDDEN', 'Solo el Responsable comunitario puede crear eventos locales.', 403)
    }
    const validated = validateCommunityEventInput({
      ...body,
      province: body.province ?? ctx.communityProvince ?? 'Pichincha',
    })
    const created = await repo.createLocalEvent({
      communityId,
      createdById: actor.userId,
      ...validated,
    })

    const memberIds = await repo.listActiveMemberIds(communityId)
    await Promise.all(
      memberIds
        .filter(uid => uid !== actor.userId)
        .map(uid =>
          notifications.notify({
            userId: uid,
            type: 'COMMUNITY_EVENT_CREATED',
            title: 'Nuevo encuentro comunitario programado',
            message: `Se programó "${created.title}" para el ${created.startsAt.toLocaleDateString('es-EC')}.`,
            resourceId: created.id,
          })
        )
    )
    return created
  }

  async function updateLocalEvent(
    communityId: string,
    eventId: string,
    actor: EventActor,
    body: Record<string, unknown>
  ) {
    const ctx = await assertAccess(communityId, actor)
    if (!ctx.canManageLocal) {
      throw new CommunityEventError('FORBIDDEN', 'Solo el Responsable comunitario puede editar eventos locales.', 403)
    }
    const existing = await repo.findLocalEventById(communityId, eventId, actor.userId)
    if (!existing) throw new CommunityEventError('NOT_FOUND', 'Evento local no encontrado.', 404)
    if (existing.status === 'CANCELLED') {
      throw new CommunityEventError('CONFLICT', 'No se puede editar un evento cancelado.', 409)
    }
    const validated = validateCommunityEventInput({
      title: body.title ?? existing.title,
      description: body.description ?? existing.description,
      startsAt: body.startsAt ?? existing.startsAt.toISOString(),
      endsAt: body.endsAt !== undefined ? body.endsAt : existing.endsAt?.toISOString(),
      timezone: body.timezone ?? existing.timezone,
      province: body.province ?? existing.province,
      canton: body.canton !== undefined ? body.canton : existing.canton,
      approximatePlace: body.approximatePlace ?? existing.approximatePlace,
    })
    return repo.updateLocalEvent(eventId, validated)
  }

  async function cancelLocalEvent(
    communityId: string,
    eventId: string,
    actor: EventActor,
    reasonRaw: unknown
  ) {
    const ctx = await assertAccess(communityId, actor)
    if (!ctx.canManageLocal) {
      throw new CommunityEventError('FORBIDDEN', 'Solo el Responsable comunitario puede cancelar eventos locales.', 403)
    }
    const existing = await repo.findLocalEventById(communityId, eventId, actor.userId)
    if (!existing) throw new CommunityEventError('NOT_FOUND', 'Evento local no encontrado.', 404)
    const reason = sanitizeEventText(reasonRaw)
    if (reason.length < 4) {
      throw new CommunityEventError('VALIDATION_ERROR', 'Indica un motivo de cancelación (mínimo 4 caracteres).', 400)
    }
    const updated = await repo.cancelLocalEvent(eventId, reason)

    const memberIds = await repo.listActiveMemberIds(communityId)
    await Promise.all(
      memberIds
        .filter(uid => uid !== actor.userId)
        .map(uid =>
          notifications.notify({
            userId: uid,
            type: 'COMMUNITY_EVENT_CANCELLED',
            title: 'Evento comunitario cancelado',
            message: `El evento "${updated.title}" fue cancelado. Motivo: ${reason}`,
            resourceId: updated.id,
          })
        )
    )
    return updated
  }

  async function toggleInterest(communityId: string, eventId: string, actor: EventActor) {
    const ctx = await assertAccess(communityId, actor)
    if (!ctx.membershipRole) {
      throw new CommunityEventError('FORBIDDEN', 'Solo integrantes activos pueden registrar participación.', 403)
    }
    const existing = await repo.findLocalEventById(communityId, eventId, actor.userId)
    if (!existing) throw new CommunityEventError('NOT_FOUND', 'Evento local no encontrado.', 404)
    if (existing.status === 'CANCELLED') {
      throw new CommunityEventError('CONFLICT', 'No puedes confirmar asistencia a un evento cancelado.', 409)
    }
    return repo.toggleInterest(eventId, actor.userId)
  }

  return { listEvents, createLocalEvent, updateLocalEvent, cancelLocalEvent, toggleInterest }
}
