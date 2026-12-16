import type { KnowledgeCategory } from '../../domain/knowledge-rules'

export interface KnowledgeRecord {
  id: string
  communityId: string
  communityName?: string
  authorId: string
  author: { id: string; name: string; role: string }
  title: string
  summary: string
  content: string
  source: string
  category: string
  originType: string
  reviewStatus: string
  reviewedById: string | null
  reviewNote: string | null
  reviewedAt: Date | null
  isDeleted: boolean
  createdAt: Date
  updatedAt: Date
}

export interface MspResourceSummary {
  id: string
  title: string
  description: string
  kind: string
  fileUrl: string | null
  createdAt: Date
}

export interface KnowledgeRepository {
  getActiveMembership(communityId: string, userId: string): Promise<{ roleInCommunity: string } | null>
  listCommunityKnowledge(params: {
    communityId: string
    q?: string
    category?: string
    reviewStatus?: string
  }): Promise<KnowledgeRecord[]>
  listPublishedMspResources(q?: string): Promise<MspResourceSummary[]>
  findById(id: string): Promise<KnowledgeRecord | null>
  createKnowledge(data: {
    communityId: string
    authorId: string
    title: string
    summary: string
    content: string
    source: string
    category: KnowledgeCategory
    originType: 'TRADITIONAL_TESTIMONY' | 'COMMUNITY_PROPOSAL'
  }): Promise<KnowledgeRecord>
  updateKnowledge(
    id: string,
    data: {
      title: string
      summary: string
      content: string
      source: string
      category: KnowledgeCategory
      reviewStatus: string
    }
  ): Promise<KnowledgeRecord>
  softDeleteKnowledge(id: string): Promise<void>
  listProposalsForMsp(status?: string): Promise<KnowledgeRecord[]>
  reviewKnowledge(
    id: string,
    data: {
      reviewStatus: 'VALIDATED' | 'NEEDS_CHANGES' | 'REJECTED'
      originType: string
      reviewNote: string
      reviewedById: string
    }
  ): Promise<KnowledgeRecord>
}

export interface KnowledgeNotificationPort {
  notify(input: {
    userId: string
    type: string
    title: string
    message: string
    resourceId?: string | null
  }): Promise<unknown>
}

export interface KnowledgeAuditPort {
  log(input: {
    actorId: string
    action: string
    targetResource: string
    targetId: string
    details?: Record<string, unknown>
  }): Promise<unknown>
}
