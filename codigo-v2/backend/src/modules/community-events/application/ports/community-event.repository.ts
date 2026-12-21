export interface LocalEventRecord {
  id: string
  communityId: string
  createdById: string
  title: string
  description: string
  startsAt: Date
  endsAt: Date | null
  timezone: string
  province: string
  canton: string | null
  approximatePlace: string
  status: string
  cancelledReason: string | null
  createdAt: Date
  updatedAt: Date
  createdBy: { id: string; name: string }
  interestCount: number
  userInterested: boolean
}

export interface InstitutionalEventSummary {
  id: string
  name: string
  description: string
  date: string
  province: string
  canton: string | null
  scope: string
  createdAt: Date
}

export interface CommunityEventRepository {
  getCommunityContext(communityId: string, userId: string): Promise<{
    communityProvince: string | null
    membershipRole: string | null
  } | null>
  listActiveMemberIds(communityId: string): Promise<string[]>
  listLocalEvents(communityId: string, userId: string): Promise<LocalEventRecord[]>
  listInstitutionalEventsForProvince(province: string | null): Promise<InstitutionalEventSummary[]>
  findLocalEventById(communityId: string, eventId: string, userId: string): Promise<LocalEventRecord | null>
  createLocalEvent(data: {
    communityId: string
    createdById: string
    title: string
    description: string
    startsAt: Date
    endsAt: Date | null
    timezone: string
    province: string
    canton: string | null
    approximatePlace: string
  }): Promise<LocalEventRecord>
  updateLocalEvent(
    eventId: string,
    data: {
      title: string
      description: string
      startsAt: Date
      endsAt: Date | null
      timezone: string
      province: string
      canton: string | null
      approximatePlace: string
    }
  ): Promise<LocalEventRecord>
  cancelLocalEvent(eventId: string, reason: string): Promise<LocalEventRecord>
  toggleInterest(eventId: string, userId: string): Promise<{ interested: boolean; interestCount: number }>
}

export interface CommunityEventNotificationPort {
  notify(input: {
    userId: string
    type: string
    title: string
    message: string
    resourceId?: string | null
  }): Promise<unknown>
}
