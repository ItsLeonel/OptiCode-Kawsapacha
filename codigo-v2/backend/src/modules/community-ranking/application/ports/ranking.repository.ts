import type { CommunityRankingCandidate } from '../../domain/ranking-rules'

export interface CommunityRankingRepository {
  loadRankingCandidates(province?: string): Promise<CommunityRankingCandidate[]>
  getCommunityEligibility(communityId: string): Promise<{
    id: string
    name: string
    status: string
    province: string | null
  } | null>
}
