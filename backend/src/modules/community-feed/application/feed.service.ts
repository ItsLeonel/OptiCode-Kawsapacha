import { CommunityFeedError } from '../domain/feed-types'
import type { CommunityFeedRepository } from './ports/feed.repository'

export interface FeedActor {
  userId: string
  role: string
}

function isMsp(role: string) {
  return role === 'ADMIN_MSP' || role === 'ADMIN_TECNICO'
}

export function createCommunityFeedService(repo: CommunityFeedRepository) {
  async function assertAccess(communityId: string, actor: FeedActor) {
    const member = await repo.getCommunityMembership(communityId, actor.userId)
    if (!member && !isMsp(actor.role)) {
      throw new CommunityFeedError('FORBIDDEN', 'No perteneces a esta comunidad.', 403)
    }
  }

  async function getCommunityFeed(
    communityId: string,
    actor: FeedActor,
    query: { type?: string; page?: number; limit?: number }
  ) {
    await assertAccess(communityId, actor)
    const province = await repo.getCommunityProvince(communityId)
    let items = await repo.loadRawFeedItems(communityId, province)

    if (query.type) {
      const t = query.type.trim().toUpperCase()
      items = items.filter(i => i.type === t)
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 15))
    const total = items.length
    const paged = items.slice((page - 1) * limit, page * limit)

    return { items: paged, total, page, limit }
  }

  async function listDirectory(
    actor: FeedActor,
    query: { q?: string; province?: string; type?: string; page?: number; limit?: number }
  ) {
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 20))
    const result = await repo.listDirectory({
      userId: actor.userId,
      q: query.q?.trim() || undefined,
      province: query.province?.trim() || undefined,
      type: query.type?.trim().toLowerCase() || undefined,
      page,
      limit,
    })
    return { ...result, page, limit }
  }

  async function listSharedGardens(communityId: string, actor: FeedActor) {
    await assertAccess(communityId, actor)
    const gardens = await repo.listSharedGardens(communityId)
    return { gardens }
  }

  return { getCommunityFeed, listDirectory, listSharedGardens }
}
