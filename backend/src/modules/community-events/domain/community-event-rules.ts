export const COMMUNITY_EVENT_STATUSES = ['SCHEDULED', 'CANCELLED', 'FINISHED'] as const
export type CommunityEventStatus = (typeof COMMUNITY_EVENT_STATUSES)[number]

export class CommunityEventError extends Error {
  constructor(
    public readonly code: 'VALIDATION_ERROR' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT',
    message: string,
    public readonly statusCode: number
  ) {
    super(message)
  }
}

export function sanitizeEventText(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

export function validateCommunityEventInput(input: {
  title?: unknown
  description?: unknown
  startsAt?: unknown
  endsAt?: unknown
  timezone?: unknown
  province?: unknown
  canton?: unknown
  approximatePlace?: unknown
}) {
  const title = sanitizeEventText(input.title)
  const description = sanitizeEventText(input.description)
  const province = sanitizeEventText(input.province)
  const canton = sanitizeEventText(input.canton) || null
  const approximatePlace = sanitizeEventText(input.approximatePlace)
  const timezone = sanitizeEventText(input.timezone) || 'America/Guayaquil'

  if (title.length < 4 || title.length > 140) {
    throw new CommunityEventError('VALIDATION_ERROR', 'El nombre del evento debe tener entre 4 y 140 caracteres.', 400)
  }
  if (description.length > 2000) {
    throw new CommunityEventError('VALIDATION_ERROR', 'La descripción no puede superar 2000 caracteres.', 400)
  }
  if (!province) {
    throw new CommunityEventError('VALIDATION_ERROR', 'La provincia del evento es obligatoria.', 400)
  }

  const startsAt = new Date(String(input.startsAt ?? ''))
  if (Number.isNaN(startsAt.getTime())) {
    throw new CommunityEventError('VALIDATION_ERROR', 'Fecha y hora de inicio inválidas.', 400)
  }

  let endsAt: Date | null = null
  if (input.endsAt) {
    const parsedEnd = new Date(String(input.endsAt))
    if (Number.isNaN(parsedEnd.getTime()) || parsedEnd <= startsAt) {
      throw new CommunityEventError('VALIDATION_ERROR', 'La fecha de fin debe ser posterior al inicio.', 400)
    }
    endsAt = parsedEnd
  }

  return { title, description, startsAt, endsAt, timezone, province, canton, approximatePlace }
}

export function computeEffectiveEventStatus(status: string, startsAt: Date, endsAt: Date | null): CommunityEventStatus {
  if (status === 'CANCELLED') return 'CANCELLED'
  const cutoff = endsAt ?? new Date(startsAt.getTime() + 4 * 60 * 60 * 1000)
  if (cutoff.getTime() < Date.now()) return 'FINISHED'
  return 'SCHEDULED'
}
