import type { CommunityFeedItem } from '../../domain/feed-types'

export interface DirectoryCommunityItem {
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

export interface SharedGardenItem {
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

export interface CommunityFeedRepository {
  getCommunityMembership(communityId: string, userId: string): Promise<{ roleInCommunity: string } | null>
  getCommunityProvince(communityId: string): Promise<string | null>
  loadRawFeedItems(communityId: string, province: string | null): Promise<CommunityFeedItem[]>
  listDirectory(params: {
    userId: string
    q?: string
    province?: string
    type?: string
    page: number
    limit: number
  }): Promise<{ items: DirectoryCommunityItem[]; total: number }>
  listSharedGardens(communityId: string): Promise<SharedGardenItem[]>
}
