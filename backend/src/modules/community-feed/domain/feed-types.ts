export type FeedItemType = 'FORUM' | 'EXPERIENCE' | 'EVENT' | 'KNOWLEDGE' | 'MSP_NOTICE'

export interface CommunityFeedItem {
  id: string
  type: FeedItemType
  title: string
  summary: string
  authorName: string
  createdAt: string
  badge?: string
  targetSpace: 'conversations' | 'experience' | 'activities' | 'wisdom'
}

export class CommunityFeedError extends Error {
  constructor(
    public readonly code: 'FORBIDDEN' | 'NOT_FOUND',
    message: string,
    public readonly statusCode: number
  ) {
    super(message)
  }
}
