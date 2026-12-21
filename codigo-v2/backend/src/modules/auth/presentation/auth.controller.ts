import type { Request, Response } from 'express'
import { registerUser, loginUser, getUserById } from '../auth.module'
import { validateRegistrationConsents } from '../domain/auth-rules'
import { ok, fail } from '../../../shared/utils/response'
import type { AuthRequest } from '../../../shared/types/index'

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password, termsAccepted, privacyAccepted, forumRulesAccepted } = req.body as {
    name?: string
    email?: string
    password?: string
    termsAccepted?: unknown
    privacyAccepted?: unknown
    forumRulesAccepted?: unknown
  }
  const cleanEmail = String(email ?? '').trim().toLowerCase()
  const fieldErrors: Record<string, string> = {}

  if (!name?.trim() || name.trim().length < 2) {
    fieldErrors['name'] = 'El nombre debe tener al menos 2 caracteres.'
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    fieldErrors['email'] = 'Escribe un correo electrónico válido.'
  }
  if (!password || password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
    fieldErrors['password'] = 'La contraseña debe tener al menos 8 caracteres, una letra y un número.'
  }
  const consentValidation = validateRegistrationConsents({
    termsAccepted,
    privacyAccepted,
    forumRulesAccepted,
  })
  Object.assign(fieldErrors, consentValidation.errors)

  const messages = Object.values(fieldErrors)
  if (messages.length > 0) {
    return void fail(res, 'VALIDATION_ERROR', messages[0], 400, fieldErrors)
  }

  try {
    const result = await registerUser(name!.trim(), cleanEmail, password!, {
      termsAccepted: true,
      privacyAccepted: true,
      forumRulesAccepted: true,
    })
    ok(res, result, 'Usuario registrado exitosamente.', 201)
  } catch (err: unknown) {
    const e = err as { code?: string; message: string; fields?: Record<string, string> }
    if (e.code === 'EMAIL_IN_USE') fail(res, 'EMAIL_IN_USE', e.message, 409, { email: e.message })
    else if (e.code === 'VALIDATION_ERROR') fail(res, 'VALIDATION_ERROR', e.message, 400, e.fields)
    else fail(res, 'INTERNAL_ERROR', 'Error al registrar el usuario.', 500)
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email?: string; password?: string }
  const cleanEmail = String(email ?? '').trim().toLowerCase()

  if (!cleanEmail) return void fail(res, 'VALIDATION_ERROR', 'Escribe tu correo electrónico.', 400, { email: 'Escribe tu correo electrónico.' })
  if (!password) return void fail(res, 'VALIDATION_ERROR', 'Escribe tu contraseña.', 400, { password: 'Escribe tu contraseña.' })

  try {
    const result = await loginUser(cleanEmail, password)
    ok(res, result, 'Sesión iniciada correctamente.')
  } catch (err: unknown) {
    const e = err as { code?: string; message: string }
    if (e.code === 'INVALID_CREDENTIALS') fail(res, 'INVALID_CREDENTIALS', e.message, 401)
    else if (e.code === 'ACCOUNT_DEACTIVATED') fail(res, 'ACCOUNT_DEACTIVATED', e.message, 403)
    else fail(res, 'INTERNAL_ERROR', 'Error al iniciar sesión.', 500)
  }
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'No autenticado.', 401)
  const user = await getUserById(req.user.userId)
  if (!user) return void fail(res, 'NOT_FOUND', 'Usuario no encontrado.', 404)
  ok(res, { user }, 'Usuario autenticado.')
}
