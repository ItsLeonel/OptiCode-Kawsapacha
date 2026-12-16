import { prisma } from '../../../infrastructure/database/prisma'
import type { ForumRepository } from '../application/ports/forum.repository'

const authorSelect = { id: true, name: true, role: true } as const

export const prismaForumRepository: ForumRepository = {
  async getActiveMembership(communityId, userId) {
    const member = await prisma.communityMember.findFirst({
      where: { communityId, userId, status: 'ACCEPTED' },
      select: { roleInCommunity: true },
    })
    if (!member) return null
    return { roleInCommunity: member.roleInCommunity as 'RESPONSABLE' | 'CUIDADOR' | 'PARTICIPANTE' }
  },

  countRecentThreadsByAuthor(communityId, authorId, since) {
    return prisma.forumThread.count({
      where: { communityId, authorId, createdAt: { gte: since } },
    })
  },

  countRecentRepliesByAuthor(threadId, authorId, since) {
    return prisma.forumReply.count({
      where: { threadId, authorId, createdAt: { gte: since } },
    })
  },

  async listThreads({ communityId, q, category, status, includeHidden, page, limit }) {
    const where: any = {
      communityId,
      isDeleted: false,
    }
    if (!includeHidden) {
      where.status = { not: 'HIDDEN' }
    }
    if (status && ['OPEN', 'CLOSED', 'HIDDEN'].includes(status)) {
      if (status !== 'HIDDEN' || includeHidden) {
        where.status = status
      }
    }
    if (category) {
      where.category = category
    }
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { content: { contains: q } },
      ]
    }

    const [rows, total] = await Promise.all([
      prisma.forumThread.findMany({
        where,
        include: {
          author: { select: authorSelect },
          _count: {
            select: {
              replies: { where: { isDeleted: false, ...(includeHidden ? {} : { status: 'VISIBLE' }) } },
            },
          },
        },
        orderBy: [{ lastActivityAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.forumThread.count({ where }),
    ])

    return {
      total,
      items: rows.map(row => ({
        id: row.id,
        communityId: row.communityId,
        authorId: row.authorId,
        title: row.title,
        content: row.content,
        category: row.category,
        status: row.status,
        moderationNote: row.moderationNote,
        moderatedById: row.moderatedById,
        moderatedAt: row.moderatedAt,
        isDeleted: row.isDeleted,
        lastActivityAt: row.lastActivityAt,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        author: row.author,
        replyCount: row._count.replies,
      })),
    }
  },

  async createThread(data) {
    const row = await prisma.forumThread.create({
      data,
      include: { author: { select: authorSelect } },
    })
    return { ...row, replyCount: 0 }
  },

  async findThreadById(communityId, threadId) {
    const row = await prisma.forumThread.findFirst({
      where: { id: threadId, communityId },
      include: {
        author: { select: authorSelect },
        _count: { select: { replies: { where: { isDeleted: false } } } },
      },
    })
    if (!row) return null
    return { ...row, replyCount: row._count.replies }
  },

  async updateThreadContent(threadId, data) {
    const row = await prisma.forumThread.update({
      where: { id: threadId },
      data,
      include: {
        author: { select: authorSelect },
        _count: { select: { replies: { where: { isDeleted: false } } } },
      },
    })
    return { ...row, replyCount: row._count.replies }
  },

  async updateThreadStatus(threadId, data) {
    const row = await prisma.forumThread.update({
      where: { id: threadId },
      data: {
        status: data.status,
        moderationNote: data.moderationNote,
        moderatedById: data.moderatedById,
        moderatedAt: new Date(),
      },
      include: {
        author: { select: authorSelect },
        _count: { select: { replies: { where: { isDeleted: false } } } },
      },
    })
    return { ...row, replyCount: row._count.replies }
  },

  async softDeleteThread(threadId, deletedById) {
    await prisma.forumThread.update({
      where: { id: threadId },
      data: { isDeleted: true, deletedAt: new Date(), deletedById },
    })
  },

  async listReplies({ threadId, includeHidden, page, limit }) {
    const where: any = {
      threadId,
      isDeleted: false,
      ...(includeHidden ? {} : { status: 'VISIBLE' }),
    }
    const [items, total] = await Promise.all([
      prisma.forumReply.findMany({
        where,
        include: { author: { select: authorSelect } },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.forumReply.count({ where }),
    ])
    return { items, total }
  },

  async createReply(data) {
    const [reply] = await prisma.$transaction([
      prisma.forumReply.create({
        data,
        include: { author: { select: authorSelect } },
      }),
      prisma.forumThread.update({
        where: { id: data.threadId },
        data: { lastActivityAt: new Date() },
      }),
    ])
    return reply
  },

  async findReplyById(replyId) {
    const row = await prisma.forumReply.findUnique({
      where: { id: replyId },
      include: {
        author: { select: authorSelect },
        thread: { select: { communityId: true, authorId: true } },
      },
    })
    if (!row) return null
    return {
      ...row,
      communityId: row.thread.communityId,
      threadAuthorId: row.thread.authorId,
    }
  },

  async updateReplyContent(replyId, content) {
    return prisma.forumReply.update({
      where: { id: replyId },
      data: { content },
      include: { author: { select: authorSelect } },
    })
  },

  async updateReplyStatus(replyId, data) {
    return prisma.forumReply.update({
      where: { id: replyId },
      data: {
        status: data.status,
        moderationNote: data.moderationNote,
        moderatedById: data.moderatedById,
        moderatedAt: new Date(),
      },
      include: { author: { select: authorSelect } },
    })
  },

  async softDeleteReply(replyId, deletedById) {
    await prisma.forumReply.update({
      where: { id: replyId },
      data: { isDeleted: true, deletedAt: new Date(), deletedById },
    })
  },

  async createReport(data) {
    const row = await prisma.forumReport.create({
      data: {
        communityId: data.communityId,
        targetType: data.targetType,
        threadId: data.threadId ?? null,
        replyId: data.replyId ?? null,
        reporterId: data.reporterId,
        reason: data.reason,
      },
      include: {
        reporter: { select: authorSelect },
        thread: { select: { title: true } },
        reply: { select: { content: true } },
      },
    })
    return {
      ...row,
      threadTitle: row.thread?.title ?? null,
      replyExcerpt: row.reply?.content ? row.reply.content.slice(0, 140) : null,
    }
  },

  async listCommunityReports(communityId, status) {
    const rows = await prisma.forumReport.findMany({
      where: { communityId, ...(status ? { status } : {}) },
      include: {
        reporter: { select: authorSelect },
        thread: { select: { title: true } },
        reply: { select: { content: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return rows.map(row => ({
      ...row,
      threadTitle: row.thread?.title ?? null,
      replyExcerpt: row.reply?.content ? row.reply.content.slice(0, 140) : null,
    }))
  },

  async listMspReports(status) {
    const rows = await prisma.forumReport.findMany({
      where: status ? { status } : {},
      include: {
        community: { select: { name: true } },
        reporter: { select: authorSelect },
        thread: { select: { title: true } },
        reply: { select: { content: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return rows.map(row => ({
      ...row,
      communityName: row.community.name,
      threadTitle: row.thread?.title ?? null,
      replyExcerpt: row.reply?.content ? row.reply.content.slice(0, 140) : null,
    }))
  },

  async findReportById(reportId) {
    const row = await prisma.forumReport.findUnique({
      where: { id: reportId },
      include: {
        community: { select: { name: true } },
        reporter: { select: authorSelect },
        thread: { select: { title: true } },
        reply: { select: { content: true } },
      },
    })
    if (!row) return null
    return {
      ...row,
      communityName: row.community.name,
      threadTitle: row.thread?.title ?? null,
      replyExcerpt: row.reply?.content ? row.reply.content.slice(0, 140) : null,
    }
  },

  async resolveReport(reportId, data) {
    const row = await prisma.forumReport.update({
      where: { id: reportId },
      data: {
        status: data.status,
        resolutionNote: data.resolutionNote,
        resolvedById: data.resolvedById,
        resolvedAt: new Date(),
      },
      include: {
        community: { select: { name: true } },
        reporter: { select: authorSelect },
        thread: { select: { title: true } },
        reply: { select: { content: true } },
      },
    })
    return {
      ...row,
      communityName: row.community.name,
      threadTitle: row.thread?.title ?? null,
      replyExcerpt: row.reply?.content ? row.reply.content.slice(0, 140) : null,
    }
  },
}
