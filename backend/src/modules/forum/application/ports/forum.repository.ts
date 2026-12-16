import type { ForumCategory, ForumReportStatus, ForumThreadStatus } from '../../domain/forum-rules'

export interface ForumAuthorSummary {
  id: string
  name: string
  role: string
}

export interface ForumThreadRecord {
  id: string
  communityId: string
  authorId: string
  title: string
  content: string
  category: string
  status: string
  moderationNote: string | null
  moderatedById: string | null
  moderatedAt: Date | null
  isDeleted: boolean
  lastActivityAt: Date
  createdAt: Date
  updatedAt: Date
  author: ForumAuthorSummary
  replyCount: number
}

export interface ForumReplyRecord {
  id: string
  threadId: string
  authorId: string
  content: string
  status: string
  moderationNote: string | null
  moderatedById: string | null
  moderatedAt: Date | null
  isDeleted: boolean
  createdAt: Date
  updatedAt: Date
  author: ForumAuthorSummary
}

export interface ForumReportRecord {
  id: string
  communityId: string
  communityName?: string
  targetType: string
  threadId: string | null
  replyId: string | null
  reporterId: string
  reason: string
  status: string
  resolutionNote: string | null
  resolvedById: string | null
  resolvedAt: Date | null
  createdAt: Date
  reporter: ForumAuthorSummary
  threadTitle?: string | null
  replyExcerpt?: string | null
}

export interface MembershipInfo {
  roleInCommunity: 'RESPONSABLE' | 'CUIDADOR' | 'PARTICIPANTE'
}

export interface ForumRepository {
  getActiveMembership(communityId: string, userId: string): Promise<MembershipInfo | null>
  countRecentThreadsByAuthor(communityId: string, authorId: string, since: Date): Promise<number>
  countRecentRepliesByAuthor(threadId: string, authorId: string, since: Date): Promise<number>
  listThreads(params: {
    communityId: string
    q?: string
    category?: string
    status?: string
    includeHidden: boolean
    page: number
    limit: number
  }): Promise<{ items: ForumThreadRecord[]; total: number }>
  createThread(data: {
    communityId: string
    authorId: string
    title: string
    content: string
    category: ForumCategory
  }): Promise<ForumThreadRecord>
  findThreadById(communityId: string, threadId: string): Promise<ForumThreadRecord | null>
  updateThreadContent(threadId: string, data: { title: string; content: string; category: ForumCategory }): Promise<ForumThreadRecord>
  updateThreadStatus(threadId: string, data: {
    status: ForumThreadStatus
    moderationNote: string | null
    moderatedById: string
  }): Promise<ForumThreadRecord>
  softDeleteThread(threadId: string, deletedById: string): Promise<void>
  listReplies(params: {
    threadId: string
    includeHidden: boolean
    page: number
    limit: number
  }): Promise<{ items: ForumReplyRecord[]; total: number }>
  createReply(data: { threadId: string; authorId: string; content: string }): Promise<ForumReplyRecord>
  findReplyById(replyId: string): Promise<(ForumReplyRecord & { communityId: string; threadAuthorId: string }) | null>
  updateReplyContent(replyId: string, content: string): Promise<ForumReplyRecord>
  updateReplyStatus(replyId: string, data: {
    status: 'VISIBLE' | 'HIDDEN'
    moderationNote: string | null
    moderatedById: string
  }): Promise<ForumReplyRecord>
  softDeleteReply(replyId: string, deletedById: string): Promise<void>
  createReport(data: {
    communityId: string
    targetType: 'THREAD' | 'REPLY'
    threadId?: string | null
    replyId?: string | null
    reporterId: string
    reason: string
  }): Promise<ForumReportRecord>
  listCommunityReports(communityId: string, status?: string): Promise<ForumReportRecord[]>
  listMspReports(status?: string): Promise<ForumReportRecord[]>
  findReportById(reportId: string): Promise<ForumReportRecord | null>
  resolveReport(reportId: string, data: {
    status: ForumReportStatus
    resolutionNote: string
    resolvedById: string
  }): Promise<ForumReportRecord>
}

export interface ForumNotificationPort {
  notify(input: {
    userId: string
    type: string
    title: string
    message: string
    resourceId?: string | null
  }): Promise<unknown>
}

export interface ForumAuditPort {
  log(input: {
    actorId: string
    action: string
    targetResource: string
    targetId: string
    details?: Record<string, unknown>
  }): Promise<unknown>
}
