import { prisma } from '../../../infrastructure/database/prisma'
import type { CommunityFeedItem } from '../domain/feed-types'
import type { CommunityFeedRepository } from '../application/ports/feed.repository'

export const prismaCommunityFeedRepository: CommunityFeedRepository = {
  getCommunityMembership(communityId, userId) {
    return prisma.communityMember.findFirst({
      where: { communityId, userId, status: 'ACCEPTED' },
      select: { roleInCommunity: true },
    })
  },

  async getCommunityProvince(communityId) {
    const row = await prisma.community.findUnique({
      where: { id: communityId },
      select: { province: true },
    })
    return row?.province ?? null
  },

  async loadRawFeedItems(communityId, province) {
    const [threads, experiences, localEvents, mspEvents, knowledge] = await Promise.all([
      prisma.forumThread.findMany({
        where: { communityId, isDeleted: false, status: { not: 'HIDDEN' } },
        include: { author: { select: { name: true } } },
        orderBy: { lastActivityAt: 'desc' },
        take: 15,
      }),
      prisma.gardenExperience.findMany({
        where: { communityId, isDeleted: false },
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.communityEvent.findMany({
        where: { communityId, status: { not: 'CANCELLED' } },
        include: { createdBy: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.mspInstitutionalEvent.findMany({
        where: province ? { OR: [{ scope: 'NACIONAL' }, { province }] } : undefined,
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.communityKnowledge.findMany({
        where: { communityId, isDeleted: false, reviewStatus: { not: 'REJECTED' } },
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
    ])

    const items: CommunityFeedItem[] = [
      ...threads.map(t => ({
        id: `forum-${t.id}`,
        type: 'FORUM' as const,
        title: t.title,
        summary: t.content.slice(0, 140),
        authorName: t.author.name,
        createdAt: t.lastActivityAt.toISOString(),
        badge: t.category,
        targetSpace: 'conversations' as const,
      })),
      ...experiences.map(e => ({
        id: `exp-${e.id}`,
        type: 'EXPERIENCE' as const,
        title: e.title,
        summary: e.content.slice(0, 140),
        authorName: e.author.name,
        createdAt: e.createdAt.toISOString(),
        badge: e.category,
        targetSpace: 'experience' as const,
      })),
      ...localEvents.map(ev => ({
        id: `event-${ev.id}`,
        type: 'EVENT' as const,
        title: ev.title,
        summary: `${ev.approximatePlace || ev.province} · ${ev.startsAt.toLocaleDateString('es-EC')}`,
        authorName: ev.createdBy.name,
        createdAt: ev.createdAt.toISOString(),
        badge: 'Evento local',
        targetSpace: 'activities' as const,
      })),
      ...mspEvents.map(ev => ({
        id: `msp-event-${ev.id}`,
        type: 'MSP_NOTICE' as const,
        title: ev.name,
        summary: ev.description.slice(0, 140) || `Actividad MSP (${ev.scope}) en ${ev.province}`,
        authorName: 'Ministerio de Salud Pública',
        createdAt: ev.createdAt.toISOString(),
        badge: `MSP · ${ev.scope}`,
        targetSpace: 'activities' as const,
      })),
      ...knowledge.map(k => ({
        id: `know-${k.id}`,
        type: 'KNOWLEDGE' as const,
        title: k.title,
        summary: k.summary.slice(0, 140),
        authorName: k.author.name,
        createdAt: k.createdAt.toISOString(),
        badge: k.reviewStatus === 'VALIDATED' ? 'Validado MSP' : 'Saber comunitario',
        targetSpace: 'wisdom' as const,
      })),
    ]
    return items
  },

  async listDirectory({ userId, q, province, type, page, limit }) {
    const where: any = {
      status: { in: ['APPROVED', 'PENDING'] },
    }
    if (province) where.province = { contains: province }
    if (type) where.type = type
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { location: { contains: q } },
        { description: { contains: q } },
      ]
    }
    const [rows, total] = await Promise.all([
      prisma.community.findMany({
        where,
        include: {
          members: { where: { status: 'ACCEPTED' }, select: { userId: true, roleInCommunity: true } },
          _count: { select: { gardens: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.community.count({ where }),
    ])

    return {
      total,
      items: rows.map(c => {
        const myMembership = c.members.find(m => m.userId === userId)
        return {
          id: c.id,
          name: c.name,
          type: c.type,
          province: c.province,
          location: c.location,
          description: c.description,
          status: c.status,
          membersCount: c.members.length,
          gardensCount: c._count.gardens,
          isMember: Boolean(myMembership),
          memberRole: myMembership?.roleInCommunity ?? null,
        }
      }),
    }
  },

  async listSharedGardens(communityId) {
    const rows = await prisma.realGarden.findMany({
      where: { communityId },
      include: {
        _count: { select: { plants: { where: { archivedAt: null } } } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return rows.map(g => ({
      id: g.id,
      name: g.name,
      kind: g.kind,
      areaM2: g.areaM2,
      province: g.province,
      canton: g.canton,
      parish: g.parish,
      soilType: g.soilType,
      irrigationAvailability: g.irrigationAvailability,
      plantsCount: g._count.plants,
      createdAt: g.createdAt.toISOString(),
    }))
  },
}
