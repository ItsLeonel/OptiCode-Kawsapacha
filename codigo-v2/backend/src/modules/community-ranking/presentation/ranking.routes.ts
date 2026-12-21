import { Router } from 'express'
import { requireAuth } from '../../../shared/middlewares/auth.middleware'
import { getRanking } from './ranking.controller'

export const communityRankingRouter = Router()
communityRankingRouter.use(requireAuth)
communityRankingRouter.get('/', getRanking)
