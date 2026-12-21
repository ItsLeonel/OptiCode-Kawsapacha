import { Router } from 'express'
import { requireAuth } from '../../../shared/middlewares/auth.middleware'
import { getDirectory, getFeed, getSharedGardens } from './feed.controller'

export const communityFeedRouter = Router({ mergeParams: true })
communityFeedRouter.use(requireAuth)
communityFeedRouter.get('/', getFeed)

export const communitySharedGardensRouter = Router({ mergeParams: true })
communitySharedGardensRouter.use(requireAuth)
communitySharedGardensRouter.get('/', getSharedGardens)

export const communityDirectoryRouter = Router()
communityDirectoryRouter.use(requireAuth)
communityDirectoryRouter.get('/', getDirectory)
