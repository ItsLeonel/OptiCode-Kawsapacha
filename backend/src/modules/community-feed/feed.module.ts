import { createCommunityFeedService } from './application/feed.service'
import { prismaCommunityFeedRepository } from './infrastructure/prisma-feed.repository'

export const communityFeedService = createCommunityFeedService(prismaCommunityFeedRepository)
