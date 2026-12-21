import { prisma } from '../../../infrastructure/database/prisma'
import type { MemberProfileRepository } from '../application/ports/member-profile.repository'

export const prismaMemberProfileRepository: MemberProfileRepository = {
  async getActiveMembership(communityId, userId) {
    const row = await prisma.communityMember.findFirst({
      where: { communityId, userId, status: 'ACCEPTED' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        community: { select: { name: true } },
      },
    })
    if (!row) return null
    return {
      userId: row.user.id,
      name: row.user.name,
      email: row.user.email,
      globalRole: row.user.role,
      roleInCommunity: row.roleInCommunity,
      joinedAt: row.joinedAt,
      communityName: row.community.name,
    }
  },

  async listTalentsByUserInCommunity(communityId, userId) {
    const rows = await prisma.memberTalent.findMany({
      where: { communityId, userId },
      include: {
        user: { select: { name: true } },
        community: { select: { name: true } },
        history: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return rows.map(r => ({ ...r, userName: r.user.name, communityName: r.community.name }))
  },

  async createTalent(data) {
    const row = await prisma.memberTalent.create({
      data: {
        userId: data.userId,
        communityId: data.communityId,
        name: data.name,
        description: data.description,
        status: data.status,
        evidenceFilePath: data.evidenceFilePath,
        evidenceMime: data.evidenceMime,
        evidenceSize: data.evidenceSize,
        evidenceNotes: data.evidenceNotes,
        history: {
          create: {
            actorId: data.userId,
            fromStatus: 'NONE',
            toStatus: data.status,
            reason: data.historyReason,
          },
        },
      },
      include: {
        user: { select: { name: true } },
        community: { select: { name: true } },
        history: { orderBy: { createdAt: 'desc' } },
      },
    })
    return { ...row, userName: row.user.name, communityName: row.community.name }
  },

  async findTalentById(talentId) {
    const row = await prisma.memberTalent.findUnique({
      where: { id: talentId },
      include: {
        user: { select: { name: true } },
        community: { select: { name: true } },
        history: { orderBy: { createdAt: 'desc' } },
      },
    })
    return row ? { ...row, userName: row.user.name, communityName: row.community.name } : null
  },

  async listTalentsForMsp(status) {
    const rows = await prisma.memberTalent.findMany({
      where: status ? { status } : {},
      include: {
        user: { select: { name: true } },
        community: { select: { name: true } },
        history: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return rows.map(r => ({ ...r, userName: r.user.name, communityName: r.community.name }))
  },

  async reviewTalent(talentId, data) {
    const row = await prisma.memberTalent.update({
      where: { id: talentId },
      data: {
        status: data.toStatus,
        reviewReason: data.reviewReason,
        reviewedById: data.reviewedById,
        reviewedAt: new Date(),
        ...(data.expiresAt !== undefined ? { expiresAt: data.expiresAt } : {}),
        history: {
          create: {
            actorId: data.reviewedById,
            fromStatus: data.fromStatus,
            toStatus: data.toStatus,
            reason: data.reviewReason,
          },
        },
      },
      include: {
        user: { select: { name: true } },
        community: { select: { name: true } },
        history: { orderBy: { createdAt: 'desc' } },
      },
    })
    return { ...row, userName: row.user.name, communityName: row.community.name }
  },
}
