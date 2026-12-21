export const FORUM_CATEGORIES = [
  'CONSULTA',
  'SABER',
  'PRACTICA',
  'ORGANIZACION',
  'OTRO',
] as const

export type ForumCategory = (typeof FORUM_CATEGORIES)[number]

export const FORUM_THREAD_STATUSES = ['OPEN', 'CLOSED', 'HIDDEN'] as const
export type ForumThreadStatus = (typeof FORUM_THREAD_STATUSES)[number]

export const FORUM_REPORT_STATUSES = [
  'PENDING',
  'RESOLVED_HIDDEN',
  'DISMISSED',
  'ESCALATED_MSP',
] as const
export type ForumReportStatus = (typeof FORUM_REPORT_STATUSES)[number]

export const FORUM_PARTICIPATION_RULES_C11 = [
  'Respeto intercultural: valorar los saberes ancestrales y el diálogo horizontal entre integrantes.',
  'Uso seguro: las conversaciones sobre plantas medicinales son educativas y no sustituyen consulta médica profesional.',
  'Pertinencia: mantener los temas enfocados en el huerto comunitario, cuidados, semillas y organización.',
  'Moderación transparente: el Responsable comunitario modera su comunidad; el ADMIN_MSP atiende reportes escalados.',
  'Sin spam ni contenido ofensivo: las publicaciones reportadas pueden ser ocultadas dejando registro auditado.',
] as const

export class ForumError extends Error {
  constructor(
    public readonly code:
      | 'VALIDATION_ERROR'
      | 'FORBIDDEN'
      | 'NOT_FOUND'
      | 'RATE_LIMITED'
      | 'CONFLICT',
    message: string,
    public readonly statusCode: number
  ) {
    super(message)
  }
}

/** Limpia etiquetas HTML y caracteres de control para prevenir XSS almacenado. */
export function sanitizePlainText(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

export function normalizeForumCategory(value: unknown): ForumCategory {
  const upper = typeof value === 'string' ? value.trim().toUpperCase() : ''
  return (FORUM_CATEGORIES as readonly string[]).includes(upper)
    ? (upper as ForumCategory)
    : 'CONSULTA'
}

export function validateThreadInput(titleRaw: unknown, contentRaw: unknown) {
  const title = sanitizePlainText(titleRaw)
  const content = sanitizePlainText(contentRaw)
  if (title.length < 4 || title.length > 140) {
    throw new ForumError('VALIDATION_ERROR', 'El título debe tener entre 4 y 140 caracteres.', 400)
  }
  if (content.length < 10 || content.length > 4000) {
    throw new ForumError('VALIDATION_ERROR', 'El contenido debe tener entre 10 y 4000 caracteres.', 400)
  }
  return { title, content }
}

export function validateReplyInput(contentRaw: unknown) {
  const content = sanitizePlainText(contentRaw)
  if (content.length < 2 || content.length > 2000) {
    throw new ForumError('VALIDATION_ERROR', 'La respuesta debe tener entre 2 y 2000 caracteres.', 400)
  }
  return content
}

export function validateModerationReason(reasonRaw: unknown, minLen = 5) {
  const reason = sanitizePlainText(reasonRaw)
  if (reason.length < minLen || reason.length > 500) {
    throw new ForumError(
      'VALIDATION_ERROR',
      `El motivo debe tener entre ${minLen} y 500 caracteres.`,
      400
    )
  }
  return reason
}

export function isMspRole(globalRole: string): boolean {
  return globalRole === 'ADMIN_MSP' || globalRole === 'ADMIN_TECNICO'
}
