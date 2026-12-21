import type { Request, Response, NextFunction } from 'express'
import { fail } from '../utils/response'

interface RateEntry {
  count: number
  resetAt: number
}

/**
 * Limitador de tasa en memoria por IP y ruta (protección básica contra fuerza bruta / abuso).
 * Configurable vía variables de entorno sin dependencias externas.
 */
export function createRateLimiter(options: { windowMs: number; max: number; message?: string }) {
  const buckets = new Map<string, RateEntry>()
  const message =
    options.message ??
    'Demasiados intentos seguidos desde esta conexión. Espera unos minutos antes de volver a intentarlo.'

  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now()
    const ip = req.ip || req.socket?.remoteAddress || 'unknown'
    const key = `${ip}:${req.baseUrl}${req.path}`

    // Limpieza ocasional para evitar crecimiento indefinido en memoria
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k)
      }
    }

    const current = buckets.get(key)
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs })
      next()
      return
    }

    current.count += 1
    if (current.count > options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000))
      res.setHeader('Retry-After', String(retryAfterSeconds))
      fail(res, 'RATE_LIMITED', message, 429)
      return
    }

    next()
  }
}

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Math.max(1, Number(process.env['AUTH_RATE_LIMIT_MAX'] ?? '40') || 40),
  message:
    'Demasiados intentos de acceso en poco tiempo. Espera unos minutos antes de volver a intentarlo.',
})
