/** Normalización de acceso y validación de consentimientos legales, sin dependencias de Prisma ni Express. */
export type GlobalRole = 'ADMIN_TECNICO' | 'ADMIN_MSP' | 'USUARIO'

export const LEGAL_CONSENT_VERSIONS = {
  terms: 'v2.0-2026',
  privacy: 'v2.0-2026',
  forumRules: 'c11-v2.0-2026',
} as const

export interface RegistrationConsentsInput {
  termsAccepted?: unknown
  privacyAccepted?: unknown
  forumRulesAccepted?: unknown
}

export function validateRegistrationConsents(input: RegistrationConsentsInput): {
  valid: boolean
  errors: Record<string, string>
  firstError?: string
} {
  const errors: Record<string, string> = {}
  if (input.termsAccepted !== true) {
    errors['termsAccepted'] = 'Debes aceptar los términos y condiciones de uso para crear tu cuenta.'
  }
  if (input.privacyAccepted !== true) {
    errors['privacyAccepted'] = 'Debes aceptar la política de uso de datos personales para crear tu cuenta.'
  }
  if (input.forumRulesAccepted !== true) {
    errors['forumRulesAccepted'] = 'Debes aceptar las reglas de participación en el foro comunitario para registrarte.'
  }
  const messages = Object.values(errors)
  return { valid: messages.length === 0, errors, firstError: messages[0] }
}

export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function normalizeGlobalRole(role: string): GlobalRole {
  return (['ADMIN_TECNICO', 'ADMIN_MSP', 'USUARIO'].includes(role) ? role : 'USUARIO') as GlobalRole
}
