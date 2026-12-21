// backend/src/modules/administration/presentation/admin.routes.ts
import { Router } from 'express'
import { requireAuth, requireGlobalRole } from '../../../shared/middlewares/auth.middleware'
import {
  createMspAccount,
  updateUserActiveStatus,
  getAdminUsers,
  getAuditLogs,
} from './admin-technical.controller'
import {
  getCommunitiesMsp,
  postReviewCommunity,
  getActivitiesMsp,
  postReviewActivity,
  getEventsMsp,
  postEventMsp,
  deleteEventMsp,
  getResourcesMsp,
  postResourceMsp,
  deleteResourceMsp,
} from './admin-msp.controller'

import { listGardens, reviewGarden, createSpecies, editSpecies, deleteSpecies } from './admin-msp-management.controller'

const router = Router()

// Todas las rutas administrativas requieren autenticación obligatoria
router.use(requireAuth)

// ─── RUTAS ADMIN TÉCNICO (Solo ADMIN_TECNICO) ─────────────────────────────────
const technicalRouter = Router()
technicalRouter.use(requireGlobalRole(['ADMIN_TECNICO']))
technicalRouter.post('/msp-users', createMspAccount)
technicalRouter.patch('/users/:id/status', updateUserActiveStatus)
technicalRouter.get('/users', getAdminUsers)
technicalRouter.get('/audit-logs', getAuditLogs)

// ─── RUTAS DE SUPERVISIÓN MSP (ADMIN_MSP y ADMIN_TECNICO) ──────────────────────
const mspRouter = Router()
mspRouter.use(requireGlobalRole(['ADMIN_MSP', 'ADMIN_TECNICO']))
// La decisión sanitaria y la publicación de fichas se reservan al MSP.
const institutional = requireGlobalRole(['ADMIN_MSP'])
mspRouter.get('/gardens', institutional, listGardens)
mspRouter.post('/gardens/:id/review', institutional, reviewGarden)
mspRouter.post('/catalog', institutional, createSpecies)
mspRouter.patch('/catalog/:id', institutional, editSpecies)
mspRouter.delete('/catalog/:id', institutional, deleteSpecies)
mspRouter.get('/communities', getCommunitiesMsp)
mspRouter.post('/communities/:id/review', postReviewCommunity)
mspRouter.get('/activities', getActivitiesMsp)
mspRouter.post('/activities/:id/review', postReviewActivity)
mspRouter.get('/events', getEventsMsp)
mspRouter.post('/events', postEventMsp)
mspRouter.delete('/events/:id', deleteEventMsp)
mspRouter.get('/resources', getResourcesMsp)
mspRouter.post('/resources', postResourceMsp)
mspRouter.delete('/resources/:id', deleteResourceMsp)

router.use('/technical', technicalRouter)
router.use('/msp', mspRouter)

export default router
