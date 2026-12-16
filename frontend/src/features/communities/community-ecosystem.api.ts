import { getToken, request } from '../../shared/api/transport'

// ─── Helper para recursos privados (fotos de experiencias / evidencias de talentos) ───

export async function fetchAuthorizedBlobUrl(apiPath: string): Promise<string> {
  const token = getToken()
  const res = await fetch(apiPath, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    throw new Error(`No autorizado para cargar recurso (${res.status})`)
  }
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

// ─── Tipos de Foro ───────────────────────────────────────────────────────────

export interface ForumAuthor {
  id: string
  name: string
  role: string
}

export interface ForumThread {
  id: string
  communityId: string
  authorId: string
  title: string
  content: string
  category: string
  status: 'OPEN' | 'CLOSED' | 'HIDDEN' | string
  moderationNote: string | null
  lastActivityAt: string
  createdAt: string
  updatedAt: string
  author: ForumAuthor
  replyCount: number
}

export interface ForumReply {
  id: string
  threadId: string
  authorId: string
  content: string
  status: string
  moderationNote: string | null
  createdAt: string
  updatedAt: string
  author: ForumAuthor
}

export interface ForumReport {
  id: string
  communityId: string
  communityName?: string
  targetType: 'THREAD' | 'REPLY' | string
  threadId: string | null
  replyId: string | null
  reason: string
  status: string
  resolutionNote: string | null
  createdAt: string
  reporter: ForumAuthor
  threadTitle?: string | null
  replyExcerpt?: string | null
}

// ─── Tipos de Experiencias ───────────────────────────────────────────────────

export interface ExperiencePhoto {
  id: string
  mimeType: string
  fileSize: number
  caption: string
  createdAt: string
  authorizedUrl: string
}

export interface GardenExperience {
  id: string
  communityId: string
  authorId: string
  author: ForumAuthor
  title: string
  content: string
  category: string
  visibility: string
  createdAt: string
  updatedAt: string
  awardsAgriculturalPoints: boolean
  photos: ExperiencePhoto[]
}

// ─── Tipos de Eventos ────────────────────────────────────────────────────────

export interface UnifiedEvent {
  id: string
  origin: 'COMMUNITY' | 'MSP'
  scope: string
  communityId: string | null
  title: string
  description: string
  startsAt: string
  endsAt: string | null
  timezone: string
  province: string
  canton: string | null
  approximatePlace: string
  status: 'SCHEDULED' | 'CANCELLED' | 'FINISHED'
  cancelledReason: string | null
  organizerName: string
  interestCount: number
  userInterested: boolean
  createdAt: string
}

// ─── Tipos de Saberes / Aprender Juntos ──────────────────────────────────────

export interface CommunityKnowledgeItem {
  id: string
  communityId: string
  communityName?: string
  authorId: string
  author: ForumAuthor
  title: string
  summary: string
  content: string
  source: string
  category: string
  originType: string
  reviewStatus: string
  reviewNote: string | null
  reviewedAt: string | null
  createdAt: string
}

export interface MspKnowledgeResource {
  id: string
  title: string
  description: string
  kind: string
  fileUrl: string | null
  originType: string
  reviewStatus: string
  source: string
  createdAt: string
}

// ─── Tipos de Feed, Directorio y Huertos Compartidos ─────────────────────────

export interface CommunityFeedItem {
  id: string
  type: 'FORUM' | 'EXPERIENCE' | 'EVENT' | 'KNOWLEDGE' | 'MSP_NOTICE'
  title: string
  summary: string
  authorName: string
  createdAt: string
  badge?: string
  targetSpace: 'conversations' | 'experience' | 'activities' | 'wisdom'
}

export interface DirectoryCommunity {
  id: string
  name: string
  type: string
  province: string | null
  location: string
  description: string
  status: string
  membersCount: number
  gardensCount: number
  isMember: boolean
  memberRole: string | null
}

export interface SharedGardenSummary {
  id: string
  name: string
  kind: string
  areaM2: number
  province: string
  canton: string
  parish: string
  soilType: string | null
  irrigationAvailability: string
  plantsCount: number
  createdAt: string
}

// ─── Tipos de Ranking ────────────────────────────────────────────────────────

export interface RankingEntry {
  position: number
  communityId: string
  name: string
  province: string
  type: string
  activeMembersCount: number
  gardensCount: number
  netPoints: number
  normalizedScore: number
  validatedActivitiesCount: number
  scoreUsed: number
}

export interface RankingResponse {
  scope: 'national' | 'province'
  province: string | null
  mode: 'total' | 'normalized'
  rule: {
    version: string
    status: string
    eligibility: string
    formula: string
    tieBreakers: string[]
  }
  podium: RankingEntry[]
  items: RankingEntry[]
  total: number
  page: number
  limit: number
  highlighted: {
    eligible: boolean
    status: string
    entry: RankingEntry | null
    reason?: string
  } | null
}

// ─── Tipos de Perfil y Talentos ──────────────────────────────────────────────

export interface TalentHistoryItem {
  id: string
  actorId: string
  fromStatus: string
  toStatus: string
  reason: string
  createdAt: string
}

export interface MemberTalent {
  id: string
  userId: string
  userName?: string
  communityId: string
  communityName?: string
  name: string
  description: string
  status: 'DECLARED' | 'PENDING_REVIEW' | 'CERTIFIED' | 'REJECTED' | 'REVOKED' | string
  isCertified: boolean
  hasEvidence: boolean
  evidenceMime: string | null
  evidenceNotes: string | null
  evidenceUrl: string | null
  reviewReason: string | null
  reviewedAt: string | null
  createdAt: string
  history: TalentHistoryItem[]
}

export interface MemberProfile {
  userId: string
  name: string
  email: string | null
  isSelf: boolean
  globalRole: string
  roleInCommunity: string
  communityName: string
  joinedAt: string
  levelInfo: {
    level: string
    points: number
    nextLevel: string | null
    remaining: number
    progressPercent: number
    thresholdsNote: string
  }
  badges: Array<{ badgeId: string; earnedAt: string }>
  talents: MemberTalent[]
}

// ─── Clientes API ────────────────────────────────────────────────────────────

export const forumApi = {
  listThreads(communityId: string, params: { q?: string; category?: string; status?: string; page?: number } = {}) {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.category) qs.set('category', params.category)
    if (params.status) qs.set('status', params.status)
    if (params.page) qs.set('page', String(params.page))
    return request<{
      items: ForumThread[]
      total: number
      page: number
      limit: number
      rules: string[]
      canModerate: boolean
    }>(`/api/communities/${communityId}/forum/threads?${qs.toString()}`)
  },
  createThread(communityId: string, data: { title: string; content: string; category: string }) {
    return request<{ thread: ForumThread }>(`/api/communities/${communityId}/forum/threads`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  getThread(communityId: string, threadId: string) {
    return request<{
      thread: ForumThread
      replies: ForumReply[]
      totalReplies: number
      canModerate: boolean
    }>(`/api/communities/${communityId}/forum/threads/${threadId}`)
  },
  updateThread(communityId: string, threadId: string, data: { title: string; content: string; category: string }) {
    return request<{ thread: ForumThread }>(`/api/communities/${communityId}/forum/threads/${threadId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },
  moderateThread(communityId: string, threadId: string, data: { status: string; reason: string }) {
    return request<{ thread: ForumThread }>(`/api/communities/${communityId}/forum/threads/${threadId}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },
  deleteThread(communityId: string, threadId: string) {
    return request<Record<string, never>>(`/api/communities/${communityId}/forum/threads/${threadId}`, {
      method: 'DELETE',
    })
  },
  createReply(communityId: string, threadId: string, content: string) {
    return request<{ reply: ForumReply }>(`/api/communities/${communityId}/forum/threads/${threadId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    })
  },
  deleteReply(communityId: string, replyId: string) {
    return request<Record<string, never>>(`/api/communities/${communityId}/forum/replies/${replyId}`, {
      method: 'DELETE',
    })
  },
  report(communityId: string, data: { targetType: 'THREAD' | 'REPLY'; threadId?: string; replyId?: string; reason: string }) {
    return request<{ report: ForumReport }>(`/api/communities/${communityId}/forum/reports`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  listReports(communityId: string, status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : ''
    return request<{ reports: ForumReport[] }>(`/api/communities/${communityId}/forum/reports${qs}`)
  },
  resolveReport(communityId: string, reportId: string, data: { decision: string; resolutionNote: string }) {
    return request<{ report: ForumReport }>(`/api/communities/${communityId}/forum/reports/${reportId}/resolve`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
}

export const experienceApi = {
  list(communityId: string, params: { q?: string; category?: string } = {}) {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.category) qs.set('category', params.category)
    return request<{ items: GardenExperience[]; total: number }>(
      `/api/communities/${communityId}/experiences?${qs.toString()}`
    )
  },
  create(communityId: string, formData: FormData) {
    return request<{ experience: GardenExperience }>(`/api/communities/${communityId}/experiences`, {
      method: 'POST',
      body: formData,
    })
  },
  update(communityId: string, expId: string, data: { title: string; content: string; category: string }) {
    return request<{ experience: GardenExperience }>(`/api/communities/${communityId}/experiences/${expId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },
  remove(communityId: string, expId: string) {
    return request<Record<string, never>>(`/api/communities/${communityId}/experiences/${expId}`, {
      method: 'DELETE',
    })
  },
}

export const communityEventsApi = {
  list(communityId: string, params: { scope?: string; status?: string; includePast?: boolean } = {}) {
    const qs = new URLSearchParams()
    if (params.scope) qs.set('scope', params.scope)
    if (params.status) qs.set('status', params.status)
    if (params.includePast) qs.set('includePast', 'true')
    return request<{ events: UnifiedEvent[]; canManageLocal: boolean }>(
      `/api/communities/${communityId}/events?${qs.toString()}`
    )
  },
  create(communityId: string, data: Record<string, unknown>) {
    return request<{ event: unknown }>(`/api/communities/${communityId}/events`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  cancel(communityId: string, eventId: string, reason: string) {
    return request<{ event: unknown }>(`/api/communities/${communityId}/events/${eventId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  },
  toggleInterest(communityId: string, eventId: string) {
    return request<{ interested: boolean; interestCount: number }>(
      `/api/communities/${communityId}/events/${eventId}/interest`,
      { method: 'POST' }
    )
  },
}

export const knowledgeApi = {
  list(communityId: string, params: { q?: string; category?: string } = {}) {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.category) qs.set('category', params.category)
    return request<{
      disclaimer: string
      communityEntries: CommunityKnowledgeItem[]
      mspResources: MspKnowledgeResource[]
    }>(`/api/communities/${communityId}/knowledge?${qs.toString()}`)
  },
  propose(communityId: string, data: { title: string; summary: string; content: string; source: string; category: string; originType: string }) {
    return request<{ entry: CommunityKnowledgeItem }>(`/api/communities/${communityId}/knowledge`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  remove(communityId: string, knowledgeId: string) {
    return request<Record<string, never>>(`/api/communities/${communityId}/knowledge/${knowledgeId}`, {
      method: 'DELETE',
    })
  },
}

export const communityFeedApi = {
  getFeed(communityId: string, type?: string) {
    const qs = type ? `?type=${encodeURIComponent(type)}` : ''
    return request<{ items: CommunityFeedItem[]; total: number }>(`/api/communities/${communityId}/feed${qs}`)
  },
  getDirectory(params: { q?: string; province?: string; type?: string } = {}) {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.province) qs.set('province', params.province)
    if (params.type) qs.set('type', params.type)
    return request<{ items: DirectoryCommunity[]; total: number }>(`/api/communities/directory?${qs.toString()}`)
  },
  getSharedGardens(communityId: string) {
    return request<{ gardens: SharedGardenSummary[] }>(`/api/communities/${communityId}/shared-gardens`)
  },
  getRanking(params: { scope?: string; province?: string; mode?: string; communityId?: string } = {}) {
    const qs = new URLSearchParams()
    if (params.scope) qs.set('scope', params.scope)
    if (params.province) qs.set('province', params.province)
    if (params.mode) qs.set('mode', params.mode)
    if (params.communityId) qs.set('communityId', params.communityId)
    return request<RankingResponse>(`/api/communities/ranking?${qs.toString()}`)
  },
}

export const memberProfileApi = {
  getProfile(communityId: string, userId: string) {
    return request<{ profile: MemberProfile }>(`/api/communities/${communityId}/members/${userId}/profile`)
  },
  declareTalent(communityId: string, formData: FormData) {
    return request<{ talent: MemberTalent }>(`/api/communities/${communityId}/talents`, {
      method: 'POST',
      body: formData,
    })
  },
}
