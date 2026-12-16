import {
  RANKING_RULE_SUMMARY,
  computeCommunityRanking,
} from '../domain/ranking-rules'
import type { CommunityRankingRepository } from './ports/ranking.repository'

export function createCommunityRankingService(repo: CommunityRankingRepository) {
  async function getRanking(query: {
    scope?: string
    province?: string
    mode?: string
    highlightCommunityId?: string
    page?: number
    limit?: number
  }) {
    const scope = query.scope?.toLowerCase() === 'province' && query.province?.trim() ? 'province' : 'national'
    const province = scope === 'province' ? query.province?.trim() : undefined
    const mode = query.mode?.toLowerCase() === 'normalized' ? 'normalized' : 'total'
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 20))

    const candidates = await repo.loadRankingCandidates(province)
    const fullRanking = computeCommunityRanking(candidates, mode)

    let highlighted: {
      eligible: boolean
      status: string
      entry: (typeof fullRanking)[number] | null
      reason?: string
    } | null = null

    if (query.highlightCommunityId) {
      const found = fullRanking.find(r => r.communityId === query.highlightCommunityId) ?? null
      if (found) {
        highlighted = { eligible: true, status: 'APPROVED', entry: found }
      } else {
        const meta = await repo.getCommunityEligibility(query.highlightCommunityId)
        if (meta) {
          highlighted = {
            eligible: meta.status === 'APPROVED',
            status: meta.status,
            entry: null,
            reason:
              meta.status !== 'APPROVED'
                ? `Tu comunidad está en estado ${meta.status}. Solo las comunidades verificadas (APPROVED) por el MSP ingresan al ranking oficial.`
                : 'Tu comunidad no corresponde al filtro provincial seleccionado.',
          }
        }
      }
    }

    const total = fullRanking.length
    const items = fullRanking.slice((page - 1) * limit, page * limit)

    return {
      scope,
      province: province ?? null,
      mode,
      rule: RANKING_RULE_SUMMARY,
      podium: fullRanking.slice(0, 3),
      items,
      total,
      page,
      limit,
      highlighted,
    }
  }

  return { getRanking }
}
