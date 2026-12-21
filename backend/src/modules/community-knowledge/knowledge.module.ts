import { createAuditService } from '../administration/application/audit.service'
import { prismaAuditRepository } from '../administration/infrastructure/prisma-audit.repository'
import { createNotification } from '../notifications/notification.module'
import { createKnowledgeService } from './application/knowledge.service'
import { prismaKnowledgeRepository } from './infrastructure/prisma-knowledge.repository'

const auditService = createAuditService(prismaAuditRepository)

export const knowledgeService = createKnowledgeService(
  prismaKnowledgeRepository,
  { notify: input => createNotification(input) },
  { log: input => auditService.logAudit(input) }
)
