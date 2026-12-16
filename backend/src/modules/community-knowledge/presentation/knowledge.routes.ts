import { Router } from 'express'
import { requireAuth, requireGlobalRole } from '../../../shared/middlewares/auth.middleware'
import {
  deleteKnowledge,
  listKnowledge,
  listMspKnowledgeProposals,
  proposeKnowledge,
  reviewKnowledgeMsp,
  updateKnowledge,
} from './knowledge.controller'

export const communityKnowledgeRouter = Router({ mergeParams: true })
communityKnowledgeRouter.use(requireAuth)

communityKnowledgeRouter.get('/', listKnowledge)
communityKnowledgeRouter.post('/', proposeKnowledge)
communityKnowledgeRouter.patch('/:knowledgeId', updateKnowledge)
communityKnowledgeRouter.delete('/:knowledgeId', deleteKnowledge)

export const mspKnowledgeRouter = Router()
mspKnowledgeRouter.use(requireAuth, requireGlobalRole(['ADMIN_MSP', 'ADMIN_TECNICO']))
mspKnowledgeRouter.get('/', listMspKnowledgeProposals)
mspKnowledgeRouter.post('/:knowledgeId/review', reviewKnowledgeMsp)
