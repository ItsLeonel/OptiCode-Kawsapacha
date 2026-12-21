import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import fs from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { env } from './infrastructure/config/env'
import { prisma } from './infrastructure/database/prisma'
import routes from './app/router'
import { errorMiddleware } from './shared/middlewares/error.middleware'
import { uploadsRoot } from './modules/media/media.module'

const app = express()
const isProduction = process.env['NODE_ENV'] === 'production'
const allowLanCors = !isProduction || process.env['ALLOW_LAN_CORS'] === 'true'

// ─── Middlewares globales ────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false,
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}))

// CORS: en producción solo acepta el dominio público explícito (salvo ALLOW_LAN_CORS=true)
const ALLOWED_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})(:\d+)?$/
app.use(cors({
  origin: (origin, callback) => {
    // Sin origen (curl, Postman, same-origin) → permitir
    if (!origin) return callback(null, true)
    if (origin === env.corsOrigin || (allowLanCors && ALLOWED_ORIGIN_PATTERN.test(origin))) {
      return callback(null, true)
    }
    callback(new Error(`CORS bloqueado para origen: ${origin}`))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// ─── Archivos estáticos endurecidos (fotos públicas de huerto/planta/comunidad) ─
app.use(
  '/uploads',
  express.static(uploadsRoot, {
    index: false,
    dotfiles: 'deny',
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Content-Security-Policy', "default-src 'none'")
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
    },
  })
)

// ─── Healthcheck (BD + almacenamiento de medios) ─────────────────────────────
app.get('/api/health', async (_req, res) => {
  let dbStatus: 'connected' | 'disconnected' = 'disconnected'
  let storageStatus: 'accessible' | 'unavailable' = 'unavailable'
  try {
    await prisma.$queryRaw`SELECT 1`
    dbStatus = 'connected'
  } catch {
    dbStatus = 'disconnected'
  }
  try {
    await fs.access(uploadsRoot, fsConstants.R_OK | fsConstants.W_OK)
    storageStatus = 'accessible'
  } catch {
    storageStatus = 'unavailable'
  }
  const healthy = dbStatus === 'connected' && storageStatus === 'accessible'
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'error',
    service: 'kawsapacha-backend',
    db: dbStatus,
    storage: storageStatus,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  })
})

// ─── Rutas de la API ─────────────────────────────────────────────────────────
app.use('/api', routes)

// ─── Ruta no encontrada ───────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'La ruta solicitada no existe en la API de Kawsapacha.' } })
})

// ─── Manejo de errores ───────────────────────────────────────────────────────
app.use(errorMiddleware)

// ─── Inicio del servidor ──────────────────────────────────────────────────────
if (require.main === module) app.listen(env.port, () => {
  console.log(`\n🌱 Kawsapacha Backend corriendo en http://localhost:${env.port}`)
  console.log(`   Healthcheck: http://localhost:${env.port}/api/health\n`)
})

export default app
