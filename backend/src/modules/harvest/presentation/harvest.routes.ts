// backend/src/modules/harvest/presentation/harvest.routes.ts
import { Router } from 'express'
import { harvestPlant, listByGarden, listByCommunity } from './harvest.controller'
import { requireAuth } from '../../../shared/middlewares/auth.middleware'
import { requireHarvestRole } from '../../../shared/middlewares/harvestRole.middleware'

// Rutas para plantas: /api/plants/:id/harvest
export const plantHarvestRouter = Router({ mergeParams: true })
// Requiere membresía activa en la comunidad (RESPONSABLE o PARTICIPANTE) o ser creador del huerto personal
plantHarvestRouter.post('/', requireAuth, requireHarvestRole, harvestPlant)

// Rutas para huertos: /api/gardens/:id/harvests
export const gardenHarvestRouter = Router({ mergeParams: true })
gardenHarvestRouter.get('/', requireAuth, listByGarden)

// Rutas para comunidades: /api/communities/:id/harvests
export const communityHarvestRouter = Router({ mergeParams: true })
communityHarvestRouter.get('/', requireAuth, listByCommunity)
