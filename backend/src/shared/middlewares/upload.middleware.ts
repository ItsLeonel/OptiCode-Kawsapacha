import multer from 'multer'
import crypto from 'crypto'
import path from 'path'
import fs from 'fs'
import { uploadsRoot } from '../../modules/media/media.module'

const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // Margen de seguridad (el cliente comprime a <= 3 MB)

function safePhotoExtension(originalname: string, mimetype: string): string {
  const ext = path.extname(originalname || '').toLowerCase()
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return ext === '.jpeg' ? '.jpg' : ext
  if (mimetype === 'image/png') return '.png'
  if (mimetype === 'image/webp') return '.webp'
  return '.jpg'
}

/** Verifica los magic bytes reales de una imagen ya escrita en disco. */
export async function verifyDiskImageMagicBytes(filePath: string, mimetype: string): Promise<boolean> {
  let handle: fs.promises.FileHandle | null = null
  try {
    handle = await fs.promises.open(filePath, 'r')
    const header = Buffer.alloc(24)
    const { bytesRead } = await handle.read(header, 0, 24, 0)
    const bytes = header.subarray(0, bytesRead)
    const png =
      bytes.length >= 24 &&
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      bytes.toString('ascii', 12, 16) === 'IHDR'
    const jpeg = bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    const webp =
      bytes.length >= 20 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP' &&
      ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16))
    if (mimetype === 'image/png') return png
    if (mimetype === 'image/jpeg' || mimetype === 'image/jpg') return jpeg
    if (mimetype === 'image/webp') return webp
    return false
  } catch {
    return false
  } finally {
    await handle?.close().catch(() => {})
  }
}

export async function removeUploadedFileSafe(filePath?: string | null): Promise<void> {
  if (!filePath) return
  await fs.promises.unlink(filePath).catch(() => {})
}

// Garantizar que la carpeta de uploads existe
const uploadDir = path.join(uploadsRoot, 'plants')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = safePhotoExtension(file.originalname, file.mimetype)
    const uniqueName = `plant-${crypto.randomUUID()}${ext}`
    cb(null, uniqueName)
  },
})

export const uploadPlantPhoto = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Solo se permiten imágenes JPG, PNG o WebP.'))
    }
  },
  limits: { fileSize: MAX_SIZE_BYTES },
}).single('picture')

// ─── Subida de fotos de actividades de la Bitácora Viva ─────────────────────────
const activityUploadDir = path.join(uploadsRoot, 'activities')
if (!fs.existsSync(activityUploadDir)) fs.mkdirSync(activityUploadDir, { recursive: true })

const activityStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, activityUploadDir),
  filename: (_req, file, cb) => {
    const ext = safePhotoExtension(file.originalname, file.mimetype)
    const uniqueName = `activity-${crypto.randomUUID()}${ext}`
    cb(null, uniqueName)
  },
})

export const uploadActivityPhoto = multer({
  storage: activityStorage,
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Solo se permiten imágenes JPG, PNG o WebP.'))
    }
  },
  limits: { fileSize: MAX_SIZE_BYTES },
}).single('photo')

