import { createAuditService } from '../administration/application/audit.service'
import { prismaAuditRepository } from '../administration/infrastructure/prisma-audit.repository'
import { createNotification } from '../notifications/notification.module'
import { createForumService } from './application/forum.service'
import { prismaForumRepository } from './infrastructure/prisma-forum.repository'

const auditService = createAuditService(prismaAuditRepository)

export const forumService = createForumService(
  prismaForumRepository,
  {
    notify: input => createNotification(input),
  },
  {
    log: input => auditService.logAudit(input),
  }
)
