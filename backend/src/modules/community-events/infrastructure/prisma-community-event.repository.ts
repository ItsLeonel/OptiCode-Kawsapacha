import { prisma } from '../../../infrastructure/database/prisma'
import type { CommunityEventRepository, LocalEventRecord } from '../application/ports/community-event.repository'

function mapLocalRow(row: any, userId: string): LocalEventRecord {
  const interests: Array<{ userId: string }> = row.interests ?? []
  return {
    id: row.id,
    communityId: row.communityId,
    createdById: row.createdById,
    title: row.title,
    description: row.description,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    timezone: row.timezone,
    province: row.province,
    canton: row.canton,
    approximatePlace: row.approximatePlace,
    status: row.status,
    cancelledReason: row.cancelledReason,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    createdBy: row.createdBy,
    interestCount: interests.length,
    userInterested: interests.some(i => i.userId === userId),
  }
}

export const prismaCommunityEventRepository: CommunityEventRepository = {
  async getCommunityContext(communityId, userId) {
    const community = await prisma.community.findUnique({
      where: { id: communityId },
      select: { province: true },
    })
    if (!community) return null
    const member = await prisma.communityMember.findFirst({
      where: { communityId, userId, status: 'ACCEPTED' },
      select: { roleInCommunity: true },
    })
    return {
      communityProvince: community.province,
      membershipRole: member?.roleInCommunity ?? null,
    }
  },

  async listActiveMemberIds(communityId) {
    const rows = await prisma.communityMember.findMany({
      where: { communityId, status: 'ACCEPTED' },
      select: { userId: true },
    })
    return rows.map(r => r.userId)
  },

  async listLocalEvents(communityId, userId) {
    const rows = await prisma.communityEvent.findMany({
      where: { communityId },
      include: {
        createdBy: { select: { id: true, name: true } },
        interests: { select: { userId: true } },
      },
      orderBy: { startsAt: 'asc' },
    })
    return rows.map(r => mapLocalRow(r, userId))
  },

  async listInstitutionalEventsForProvince(province) {
    const rows = await prisma.mspInstitutionalEvent.findMany({
      where: province
        ? {
            OR: [
              { scope: 'NACIONAL' },
              { province: { equals: province } },
            ],
          }
        : undefined,
      orderBy: { date: 'asc' },
      take: 100,
    })
    return rows
  },

  async findLocalEventById(communityId, eventId, userId) {
    const row = await prisma.communityEvent.findFirst({
      where: { id: eventId, communityId },
      include: {
        createdBy: { select: { id: true, name: true } },
        interests: { select: { userId: true } },
      },
    })
    return row ? mapLocalRow(row, userId) : null
  },

  async createLocalEvent(data) {
    const row = await prisma.communityEvent.create({
      data,
      include: {
        createdBy: { select: { id: true, name: true } },
        interests: { select: { userId: true } },
      },
    })
    return mapLocalRow(row, data.createdById)
  },

  async updateLocalEvent(eventId, data) {
    const row = await prisma.communityEvent.update({
      where: { id: eventId },
      data,
      include: {
        createdBy: { select: { id: true, name: true } },
        interests: { select: { userId: true } },
      },
    })
    return mapLocalRow(row, '')
  },

  async cancelLocalEvent(eventId, reason) {
    const row = await prisma.communityEvent.update({
      where: { id: eventId },
      data: { status: 'CANCELLED', cancelledReason: reason },
      include: {
        createdBy: { select: { id: true, name: true } },
        interests: { select: { userId: true } },
      },
    })
    return mapLocalRow(row, '')
  },

  async toggleInterest(eventId, userId) {
    const existing = await prisma.communityEventInterest.findUnique({
      where: { eventId_userId: { eventId, userId } },
    })
    if (existing) {
      await prisma.communityEventInterest.delete({ where: { id: existing.id } })
      const count = await prisma.communityEventInterest.count({ where: { eventId } })
      return { interested: false, interestCount: count }
    }
    await prisma.communityEventInterest.create({ data: { eventId, userId } })
    const count = await prisma.communityEventInterest.count({ where: { eventId } })
    return { interested: true, interestCount: count }
  },
}
