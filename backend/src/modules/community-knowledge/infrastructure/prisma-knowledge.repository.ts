import { prisma } from '../../../infrastructure/database/prisma'
import type { KnowledgeRepository } from '../application/ports/knowledge.repository'

const authorSelect = { id: true, name: true, role: true } as const

export const prismaKnowledgeRepository: KnowledgeRepository = {
  getActiveMembership(communityId, userId) {
    return prisma.communityMember.findFirst({
      where: { communityId, userId, status: 'ACCEPTED' },
      select: { roleInCommunity: true },
    })
  },

  async listCommunityKnowledge({ communityId, q, category, reviewStatus }) {
    const where: any = { communityId, isDeleted: false }
    if (category) where.category = category
    if (reviewStatus) where.reviewStatus = reviewStatus
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { summary: { contains: q } },
        { content: { contains: q } },
      ]
    }
    const rows = await prisma.communityKnowledge.findMany({
      where,
      include: {
        author: { select: authorSelect },
        community: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return rows.map(r => ({ ...r, communityName: r.community.name }))
  },

  async listPublishedMspResources(q) {
    const where: any = { published: true }
    if (q) {
      where.OR = [{ title: { contains: q } }, { description: { contains: q } }]
    }
    return prisma.mspEducationalResource.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
  },

  async findById(id) {
    const row = await prisma.communityKnowledge.findUnique({
      where: { id },
      include: {
        author: { select: authorSelect },
        community: { select: { name: true } },
      },
    })
    return row ? { ...row, communityName: row.community.name } : null
  },

  async createKnowledge(data) {
    const row = await prisma.communityKnowledge.create({
      data: {
        ...data,
        reviewStatus: 'PENDING_REVIEW',
      },
      include: {
        author: { select: authorSelect },
        community: { select: { name: true } },
      },
    })
    return { ...row, communityName: row.community.name }
  },

  async updateKnowledge(id, data) {
    const row = await prisma.communityKnowledge.update({
      where: { id },
      data,
      include: {
        author: { select: authorSelect },
        community: { select: { name: true } },
      },
    })
    return { ...row, communityName: row.community.name }
  },

  async softDeleteKnowledge(id) {
    await prisma.communityKnowledge.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    })
  },

  async listProposalsForMsp(status) {
    const where: any = { isDeleted: false }
    if (status) where.reviewStatus = status
    const rows = await prisma.communityKnowledge.findMany({
      where,
      include: {
        author: { select: authorSelect },
        community: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return rows.map(r => ({ ...r, communityName: r.community.name }))
  },

  async reviewKnowledge(id, data) {
    const row = await prisma.communityKnowledge.update({
      where: { id },
      data: {
        reviewStatus: data.reviewStatus,
        originType: data.originType,
        reviewNote: data.reviewNote,
        reviewedById: data.reviewedById,
        reviewedAt: new Date(),
      },
      include: {
        author: { select: authorSelect },
        community: { select: { name: true } },
      },
    })
    return { ...row, communityName: row.community.name }
  },
}
