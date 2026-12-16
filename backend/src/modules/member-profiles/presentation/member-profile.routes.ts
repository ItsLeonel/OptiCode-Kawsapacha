import { Router } from 'express'
import multer from 'multer'
import { requireAuth, requireGlobalRole } from '../../../shared/middlewares/auth.middleware'
import {
  TALENT_EVIDENCE_ALLOWED_MIMES,
  TALENT_EVIDENCE_MAX_BYTES,
} from '../domain/profile-rules'
import {
  declareOrRequestTalent,
  getMemberProfile,
  getTalentEvidence,
  listMspTalents,
  reviewTalentMsp,
} from './member-profile.controller'

const uploadEvidence = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TALENT_EVIDENCE_MAX_BYTES, files: 1, fields: 15, fieldSize: 32 * 1024 },
  fileFilter: (_req, file, done) =>
    (TALENT_EVIDENCE_ALLOWED_MIMES as readonly string[]).includes(file.mimetype)
      ? done(null, true)
      : done(new Error('Solo se permiten evidencias JPG, PNG, WebP o PDF.')),
}).single('evidence')

export const communityMemberProfileRouter = Router({ mergeParams: true })
communityMemberProfileRouter.use(requireAuth)

communityMemberProfileRouter.get('/members/:userId/profile', getMemberProfile)
communityMemberProfileRouter.post('/talents', uploadEvidence, declareOrRequestTalent)
communityMemberProfileRouter.get('/talents/:talentId/evidence', getTalentEvidence)

export const mspTalentRouter = Router()
mspTalentRouter.use(requireAuth, requireGlobalRole(['ADMIN_MSP', 'ADMIN_TECNICO']))
mspTalentRouter.get('/', listMspTalents)
mspTalentRouter.post('/:talentId/review', reviewTalentMsp)
