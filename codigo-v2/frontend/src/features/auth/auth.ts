export type AuthMode = 'register' | 'login'
export type AuthValues = {
  name: string
  email: string
  password: string
  confirmPassword: string
  termsAccepted: boolean
  privacyAccepted: boolean
  forumRulesAccepted: boolean
}
export type AuthFieldName = 'name' | 'email' | 'password' | 'confirmPassword'
export type AuthConsentName = 'termsAccepted' | 'privacyAccepted' | 'forumRulesAccepted'
export type AuthErrorKey = AuthFieldName | AuthConsentName
export type AuthErrors = Partial<Record<AuthErrorKey, string>>
export type AuthSubmission =
  | {
      mode: 'register'
      name: string
      email: string
      password: string
      termsAccepted: boolean
      privacyAccepted: boolean
      forumRulesAccepted: boolean
    }
  | { mode: 'login'; email: string; password: string }
/** El adaptador solo confirma authenticated tras verificar una sesión real. */
export type AuthSubmitHandler = (submission: AuthSubmission) => Promise<{ message: string; authenticated?: boolean }>

export const AUTH_FIELDS: Record<AuthMode, AuthFieldName[]> = {
  register: ['name', 'email', 'password', 'confirmPassword'],
  login: ['email', 'password'],
}

export const AUTH_CONSENT_FIELDS: readonly AuthConsentName[] = [
  'termsAccepted',
  'privacyAccepted',
  'forumRulesAccepted',
]

export function validateAuth(values: AuthValues, mode: AuthMode): AuthErrors {
  const errors: AuthErrors = {}
  if (mode === 'register' && values.name.trim().length < 2) {
    errors.name = 'Escribe tu nombre completo (al menos 2 caracteres).'
  }
  if (!values.email.trim()) {
    errors.email = 'Escribe tu correo electrónico.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Escribe un correo válido, por ejemplo: nombre@correo.com.'
  }
  if (!values.password) {
    errors.password = 'Escribe tu contraseña.'
  } else if (mode === 'register' && (values.password.length < 8 || !/\p{L}/u.test(values.password) || !/\d/.test(values.password))) {
    errors.password = 'Usa al menos 8 caracteres, una letra y un número.'
  }
  if (mode === 'register') {
    if (!values.confirmPassword) {
      errors.confirmPassword = 'Confirma tu contraseña.'
    } else if (values.confirmPassword !== values.password) {
      errors.confirmPassword = 'Las contraseñas deben coincidir.'
    }
    if (!values.termsAccepted) {
      errors.termsAccepted = 'Debes aceptar los términos y condiciones de uso para registrarte.'
    }
    if (!values.privacyAccepted) {
      errors.privacyAccepted = 'Debes aceptar la política de uso de datos personales para registrarte.'
    }
    if (!values.forumRulesAccepted) {
      errors.forumRulesAccepted = 'Debes aceptar las reglas de participación en el foro comunitario.'
    }
  }
  return errors
}

export function toAuthSubmission(values: AuthValues, mode: AuthMode): AuthSubmission {
  const credentials = { email: values.email.trim().toLowerCase(), password: values.password }
  return mode === 'register'
    ? {
        mode,
        name: values.name.trim(),
        ...credentials,
        termsAccepted: values.termsAccepted,
        privacyAccepted: values.privacyAccepted,
        forumRulesAccepted: values.forumRulesAccepted,
      }
    : { mode, ...credentials }
}
