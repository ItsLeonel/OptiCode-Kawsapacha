import { createAuditService } from '../administration/application/audit.service'
import { prismaAuditRepository } from '../administration/infrastructure/prisma-audit.repository'
import { createNotification } from '../notifications/notification.module'
import { getUserRewardsSummary } from '../rewards/rewards.module'
import { createMemberProfileService } from './application/member-profile.service'
import { prismaMemberProfileRepository } from './infrastructure/prisma-member-profile.repository'
import { privateTalentEvidenceStorage } from './infrastructure/private-talent-evidence.storage'

const auditService = createAuditService(prismaAuditRepository)

export const memberProfileService = createMemberProfileService(
  prismaMemberProfileRepository,
  { getSummary: userId => getUserRewardsSummary(userId) },
  privateTalentEvidenceStorage,
  { notify: input => createNotification(input) },
  { log: input => auditService.logAudit(input) }
)
