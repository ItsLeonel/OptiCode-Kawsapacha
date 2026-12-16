export const EXPERIENCE_CATEGORIES = [
  'COSECHA',
  'SIEMBRA',
  'APRENDIZAJE',
  'TESTIMONIO',
] as const

export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number]

export const EXPERIENCE_VISIBILITIES = ['COMMUNITY_ONLY', 'PUBLIC_COMMUNITIES'] as const
export type ExperienceVisibility = (typeof EXPERIENCE_VISIBILITIES)[number]

export const EXPERIENCE_MAX_PHOTO_BYTES = 4 * 1024 * 1024
export const EXPERIENCE_ALLOWED_MIMES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const

export class ExperienceError extends Error {
  constructor(
    public readonly code: 'VALIDATION_ERROR' | 'FORBIDDEN' | 'NOT_FOUND',
    message: string,
    public readonly statusCode: number
  ) {
    super(message)
  }
}

export function sanitizeExperienceText(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

export function normalizeExperienceCategory(value: unknown): ExperienceCategory {
  const upper = typeof value === 'string' ? value.trim().toUpperCase() : ''
  return (EXPERIENCE_CATEGORIES as readonly string[]).includes(upper)
    ? (upper as ExperienceCategory)
    : 'TESTIMONIO'
}

export function normalizeExperienceVisibility(value: unknown): ExperienceVisibility {
  const upper = typeof value === 'string' ? value.trim().toUpperCase() : ''
  return (EXPERIENCE_VISIBILITIES as readonly string[]).includes(upper)
    ? (upper as ExperienceVisibility)
    : 'COMMUNITY_ONLY'
}

export function validateExperienceInput(titleRaw: unknown, contentRaw: unknown) {
  const title = sanitizeExperienceText(titleRaw)
  const content = sanitizeExperienceText(contentRaw)
  if (title.length < 4 || title.length > 140) {
    throw new ExperienceError('VALIDATION_ERROR', 'El título debe tener entre 4 y 140 caracteres.', 400)
  }
  if (content.length < 10 || content.length > 3000) {
    throw new ExperienceError('VALIDATION_ERROR', 'El relato debe tener entre 10 y 3000 caracteres.', 400)
  }
  return { title, content }
}
