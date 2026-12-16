import { createNotification } from '../notifications/notification.module'
import { createCommunityEventService } from './application/community-event.service'
import { prismaCommunityEventRepository } from './infrastructure/prisma-community-event.repository'

export const communityEventService = createCommunityEventService(
  prismaCommunityEventRepository,
  { notify: input => createNotification(input) }
)
