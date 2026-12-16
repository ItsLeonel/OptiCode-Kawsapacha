export const TALENT_STATUSES = [
  'DECLARED',
  'PENDING_REVIEW',
  'CERTIFIED',
  'REJECTED',
  'REVOKED',
] as const

export type TalentStatus = (typeof TALENT_STATUSES)[number]

export const TALENT_EVIDENCE_MAX_BYTES = 5 * 1024 * 1024
export const TALENT_EVIDENCE_ALLOWED_MIMES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const

export const LEVEL_THRESHOLDS_NOTE_C02 =
  'Umbrales locales vigentes (Aprendiz: 0, Oficial: 100, Maestro: 300 Semillas de vida), calculados desde el motor de recompensas del servidor y sujetos a ratificación institucional (C-02).'

export class MemberProfileError extends Error {
  constructor(
    public readonly code: 'VALIDATION_ERROR' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT',
    message: string,
    public readonly statusCode: number
  ) {
    super(message)
  }
}

export function sanitizeProfileText(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

export function validateTalentInput(nameRaw: unknown, descriptionRaw: unknown, evidenceNotesRaw: unknown) {
  const name = sanitizeProfileText(nameRaw)
  const description = sanitizeProfileText(descriptionRaw)
  const evidenceNotes = sanitizeProfileText(evidenceNotesRaw)

  if (name.length < 3 || name.length > 100) {
    throw new MemberProfileError('VALIDATION_ERROR', 'El nombre del talento debe tener entre 3 y 100 caracteres.', 400)
  }
  if (description.length > 1000) {
    throw new MemberProfileError('VALIDATION_ERROR', 'La descripción no puede superar 1000 caracteres.', 400)
  }
  if (evidenceNotes.length > 1000) {
    throw new MemberProfileError('VALIDATION_ERROR', 'Las notas de evidencia no pueden superar 1000 caracteres.', 400)
  }
  return { name, description, evidenceNotes }
}
