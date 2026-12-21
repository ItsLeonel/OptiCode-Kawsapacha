import { prisma } from '../../../infrastructure/database/prisma'
import type { CommunityRankingRepository } from '../application/ports/ranking.repository'

export const prismaCommunityRankingRepository: CommunityRankingRepository = {
  async loadRankingCandidates(province) {
    const communities = await prisma.community.findMany({
      where: {
        status: 'APPROVED',
        ...(province ? { province: { equals: province } } : {}),
      },
      include: {
        _count: {
          select: {
            members: { where: { status: 'ACCEPTED' } },
            gardens: true,
          },
        },
        gardens: {
          select: {
            id: true,
            activities: {
              where: { voidedAt: null, reviewStatus: { not: 'REJECTED' } },
              select: { id: true },
            },
          },
        },
      },
    })

    // Recolectar todos los IDs de actividades válidas para evitar N+1
    const activityToCommunity = new Map<string, string>()
    const validActivityCounts = new Map<string, number>()

    for (const c of communities) {
      let count = 0
      for (const g of c.gardens) {
        for (const act of g.activities) {
          activityToCommunity.set(act.id, c.id)
          count++
        }
      }
      validActivityCounts.set(c.id, count)
    }

    const allActivityIds = [...activityToCommunity.keys()]
    const netPointsByCommunity = new Map<string, number>()

    if (allActivityIds.length > 0) {
      const ledgers = await prisma.rewardLedger.findMany({
        where: { sourceId: { in: allActivityIds } },
        select: { sourceId: true, pointsDelta: true },
      })
      for (const ledger of ledgers) {
        const communityId = activityToCommunity.get(ledger.sourceId)
        if (!communityId) continue
        netPointsByCommunity.set(
          communityId,
          (netPointsByCommunity.get(communityId) ?? 0) + ledger.pointsDelta
        )
      }
    }

    return communities.map(c => ({
      communityId: c.id,
      name: c.name,
      province: c.province,
      type: c.type,
      status: c.status,
      createdAt: c.createdAt,
      activeMembersCount: c._count.members,
      gardensCount: c._count.gardens,
      netPoints: Math.max(0, netPointsByCommunity.get(c.id) ?? 0),
      validatedActivitiesCount: validActivityCounts.get(c.id) ?? 0,
    }))
  },

  getCommunityEligibility(communityId) {
    return prisma.community.findUnique({
      where: { id: communityId },
      select: { id: true, name: true, status: true, province: true },
    })
  },
}
