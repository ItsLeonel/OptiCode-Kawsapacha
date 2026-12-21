import { createCommunityRankingService } from './application/ranking.service'
import { prismaCommunityRankingRepository } from './infrastructure/prisma-ranking.repository'

export const communityRankingService = createCommunityRankingService(prismaCommunityRankingRepository)
