import { Router } from 'express'
import multer from 'multer'
import { requireAuth } from '../../../shared/middlewares/auth.middleware'
import {
  EXPERIENCE_ALLOWED_MIMES,
  EXPERIENCE_MAX_PHOTO_BYTES,
} from '../domain/experience-rules'
import {
  createExperience,
  deleteExperience,
  getExperience,
  getExperiencePhoto,
  listExperiences,
  updateExperience,
} from './experience.controller'

const uploadExperiencePhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: EXPERIENCE_MAX_PHOTO_BYTES, files: 4, fields: 20, fieldSize: 32 * 1024 },
  fileFilter: (_req, file, done) =>
    (EXPERIENCE_ALLOWED_MIMES as readonly string[]).includes(file.mimetype)
      ? done(null, true)
      : done(new Error('Solo se permiten imágenes JPG, PNG o WebP.')),
}).array('photos', 4)

export const communityExperienceRouter = Router({ mergeParams: true })
communityExperienceRouter.use(requireAuth)

communityExperienceRouter.get('/', listExperiences)
communityExperienceRouter.post('/', uploadExperiencePhotos, createExperience)
communityExperienceRouter.get('/:expId', getExperience)
communityExperienceRouter.patch('/:expId', updateExperience)
communityExperienceRouter.delete('/:expId', deleteExperience)
communityExperienceRouter.get('/:expId/photos/:photoId', getExperiencePhoto)
