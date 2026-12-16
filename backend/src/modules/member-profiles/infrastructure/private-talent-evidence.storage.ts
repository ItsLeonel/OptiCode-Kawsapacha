import { randomUUID } from 'crypto'
import { mkdir, readFile, unlink, writeFile } from 'fs/promises'
import path from 'path'
import {
  MemberProfileError,
  TALENT_EVIDENCE_MAX_BYTES,
} from '../domain/profile-rules'
import type { TalentEvidenceStoragePort } from '../application/ports/member-profile.repository'

const privateMediaRoot = path.resolve(
  process.env['PRIVATE_MEDIA_DIR'] || path.resolve(__dirname, '../../../../private_media')
)
const talentsFolder = path.join(privateMediaRoot, 'talents')

function detectEvidenceExtension(file: { buffer: Buffer; mimetype: string; size: number }): {
  ext: string
  mimeType: string
} {
  const bytes = file.buffer
  const png =
    bytes.length >= 24 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    bytes.toString('ascii', 12, 16) === 'IHDR'
  const jpeg = bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  const webp =
    bytes.length >= 20 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  const pdf = bytes.length >= 5 && bytes.toString('ascii', 0, 5) === '%PDF-'

  let detected: { ext: string; mimeType: string } | null = null
  if (file.mimetype === 'image/png' && png) detected = { ext: 'png', mimeType: 'image/png' }
  else if ((file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') && jpeg)
    detected = { ext: 'jpg', mimeType: 'image/jpeg' }
  else if (file.mimetype === 'image/webp' && webp) detected = { ext: 'webp', mimeType: 'image/webp' }
  else if (file.mimetype === 'application/pdf' && pdf) detected = { ext: 'pdf', mimeType: 'application/pdf' }

  if (!detected || !file.size || file.size > TALENT_EVIDENCE_MAX_BYTES) {
    throw new MemberProfileError(
      'VALIDATION_ERROR',
      'La evidencia debe ser una imagen JPG, PNG, WebP o PDF válido de hasta 5 MB.',
      400
    )
  }
  return detected
}

export const privateTalentEvidenceStorage: TalentEvidenceStoragePort = {
  async saveEvidence(file) {
    const { ext, mimeType } = detectEvidenceExtension(file)
    const filename = `${randomUUID()}.${ext}`
    await mkdir(talentsFolder, { recursive: true })
    await writeFile(path.join(talentsFolder, filename), file.buffer, { flag: 'wx' })
    return { filePath: filename, mimeType, fileSize: file.size }
  },

  async readEvidence(filePath) {
    if (!/^[a-f0-9-]+\.(jpg|png|webp|pdf)$/.test(filePath)) {
      throw new MemberProfileError('NOT_FOUND', 'Evidencia no encontrada.', 404)
    }
    try {
      return await readFile(path.join(talentsFolder, filePath))
    } catch {
      throw new MemberProfileError('NOT_FOUND', 'Archivo de evidencia no disponible.', 404)
    }
  },

  async removeEvidence(filePath) {
    if (!/^[a-f0-9-]+\.(jpg|png|webp|pdf)$/.test(filePath)) return
    await unlink(path.join(talentsFolder, filePath)).catch(() => {})
  },
}
