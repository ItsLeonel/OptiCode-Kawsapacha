import type { TalentStatus } from '../../domain/profile-rules'

export interface TalentHistoryRecord {
  id: string
  actorId: string
  fromStatus: string
  toStatus: string
  reason: string
  createdAt: Date
}

export interface MemberTalentRecord {
  id: string
  userId: string
  communityId: string
  communityName?: string
  userName?: string
  name: string
  description: string
  status: string
  evidenceFilePath: string | null
  evidenceMime: string | null
  evidenceSize: number | null
  evidenceNotes: string | null
  reviewedById: string | null
  reviewReason: string | null
  reviewedAt: Date | null
  expiresAt: Date | null
  createdAt: Date
  updatedAt: Date
  history: TalentHistoryRecord[]
}

export interface MemberBasicInfo {
  userId: string
  name: string
  email: string
  globalRole: string
  roleInCommunity: string
  joinedAt: Date
  communityName: string
}

export interface RewardsSummaryPort {
  getSummary(userId: string): Promise<{
    points: number
    level: string
    nextLevel: string | null
    remaining: number
    progressPercent: number
    badges: Array<{ badgeId: string; earnedAt: Date }>
  }>
}

export interface TalentEvidenceStoragePort {
  saveEvidence(file: { buffer: Buffer; mimetype: string; size: number }): Promise<{
    filePath: string
    mimeType: string
    fileSize: number
  }>
  readEvidence(filePath: string): Promise<Buffer>
  removeEvidence(filePath: string): Promise<void>
}

export interface MemberProfileRepository {
  getActiveMembership(communityId: string, userId: string): Promise<MemberBasicInfo | null>
  listTalentsByUserInCommunity(communityId: string, userId: string): Promise<MemberTalentRecord[]>
  createTalent(data: {
    userId: string
    communityId: string
    name: string
    description: string
    status: 'DECLARED' | 'PENDING_REVIEW'
    evidenceFilePath: string | null
    evidenceMime: string | null
    evidenceSize: number | null
    evidenceNotes: string | null
    historyReason: string
  }): Promise<MemberTalentRecord>
  findTalentById(talentId: string): Promise<MemberTalentRecord | null>
  listTalentsForMsp(status?: string): Promise<MemberTalentRecord[]>
  reviewTalent(
    talentId: string,
    data: {
      fromStatus: string
      toStatus: TalentStatus
      reviewReason: string
      reviewedById: string
      expiresAt?: Date | null
    }
  ): Promise<MemberTalentRecord>
}

export interface ProfileNotificationPort {
  notify(input: {
    userId: string
    type: string
    title: string
    message: string
    resourceId?: string | null
  }): Promise<unknown>
}

export interface ProfileAuditPort {
  log(input: {
    actorId: string
    action: string
    targetResource: string
    targetId: string
    details?: Record<string, unknown>
  }): Promise<unknown>
}
