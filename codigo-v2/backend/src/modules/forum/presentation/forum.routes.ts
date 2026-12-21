import { Router } from 'express'
import { requireAuth, requireGlobalRole } from '../../../shared/middlewares/auth.middleware'
import {
  createReply,
  createReport,
  createThread,
  deleteReply,
  deleteThread,
  getThreadDetail,
  listCommunityReports,
  listMspReports,
  listThreads,
  moderateThread,
  resolveCommunityReport,
  resolveMspReport,
  updateReply,
  updateThread,
} from './forum.controller'

export const communityForumRouter = Router({ mergeParams: true })
communityForumRouter.use(requireAuth)

communityForumRouter.get('/threads', listThreads)
communityForumRouter.post('/threads', createThread)
communityForumRouter.get('/threads/:threadId', getThreadDetail)
communityForumRouter.patch('/threads/:threadId', updateThread)
communityForumRouter.patch('/threads/:threadId/moderate', moderateThread)
communityForumRouter.delete('/threads/:threadId', deleteThread)
communityForumRouter.post('/threads/:threadId/replies', createReply)
communityForumRouter.patch('/replies/:replyId', updateReply)
communityForumRouter.delete('/replies/:replyId', deleteReply)
communityForumRouter.post('/reports', createReport)
communityForumRouter.get('/reports', listCommunityReports)
communityForumRouter.post('/reports/:reportId/resolve', resolveCommunityReport)

export const mspForumRouter = Router()
mspForumRouter.use(requireAuth, requireGlobalRole(['ADMIN_MSP', 'ADMIN_TECNICO']))
mspForumRouter.get('/', listMspReports)
mspForumRouter.post('/:reportId/resolve', resolveMspReport)
