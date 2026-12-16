import { randomUUID } from 'crypto'
import { mkdir, readFile, unlink, writeFile } from 'fs/promises'
import path from 'path'
import {
  EXPERIENCE_MAX_PHOTO_BYTES,
  ExperienceError,
} from '../domain/experience-rules'
import type { ExperienceStoragePort, UploadedPhotoBuffer } from '../application/ports/experience.repository'

const privateMediaRoot = path.resolve(
  process.env['PRIVATE_MEDIA_DIR'] || path.resolve(__dirname, '../../../../private_media')
)
const experiencesFolder = path.join(privateMediaRoot, 'experiences')

function detectPhotoExtension(file: UploadedPhotoBuffer): string {
  const bytes = file.buffer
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

  const ext =
    file.mimetype === 'image/png' && png
      ? 'png'
      : (file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') && jpeg
      ? 'jpg'
      : file.mimetype === 'image/webp' && webp
      ? 'webp'
      : null

  if (!ext || !file.size || file.size > EXPERIENCE_MAX_PHOTO_BYTES) {
    throw new ExperienceError(
      'VALIDATION_ERROR',
      'Solo se permiten imágenes JPG, PNG o WebP válidas de hasta 4 MB.',
      400
    )
  }
  return ext
}

export const privateExperiencePhotoStorage: ExperienceStoragePort = {
  async savePrivatePhoto(file) {
    const ext = detectPhotoExtension(file)
    const filename = `${randomUUID()}.${ext}`
    await mkdir(experiencesFolder, { recursive: true })
    const fullPath = path.join(experiencesFolder, filename)
    await writeFile(fullPath, file.buffer, { flag: 'wx' })
    return {
      filePath: filename,
      mimeType: ext === 'jpg' ? 'image/jpeg' : `image/${ext}`,
      fileSize: file.size,
    }
  },

  async readPrivatePhoto(filePath) {
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filePath)) {
      throw new ExperienceError('NOT_FOUND', 'Fotografía no encontrada.', 404)
    }
    try {
      return await readFile(path.join(experiencesFolder, filePath))
    } catch {
      throw new ExperienceError('NOT_FOUND', 'Archivo de fotografía no disponible.', 404)
    }
  },

  async removePrivatePhoto(filePath) {
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filePath)) return
    await unlink(path.join(experiencesFolder, filePath)).catch(() => {})
  },
}
