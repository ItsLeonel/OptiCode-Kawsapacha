import {
  LEVEL_THRESHOLDS_NOTE_C02,
  MemberProfileError,
  sanitizeProfileText,
  validateTalentInput,
  type TalentStatus,
} from '../domain/profile-rules'
import type {
  MemberProfileRepository,
  MemberTalentRecord,
  ProfileAuditPort,
  ProfileNotificationPort,
  RewardsSummaryPort,
  TalentEvidenceStoragePort,
} from './ports/member-profile.repository'

export interface ProfileActor {
  userId: string
  role: string
}

function isMsp(role: string) {
  return role === 'ADMIN_MSP' || role === 'ADMIN_TECNICO'
}

function mapTalent(t: MemberTalentRecord, canDownloadEvidence: boolean) {
  return {
    id: t.id,
    userId: t.userId,
    userName: t.userName,
    communityId: t.communityId,
    communityName: t.communityName,
    name: t.name,
    description: t.description,
    status: t.status,
    isCertified: t.status === 'CERTIFIED',
    hasEvidence: Boolean(t.evidenceFilePath),
    evidenceMime: t.evidenceMime,
    evidenceNotes: t.evidenceNotes,
    evidenceUrl:
      canDownloadEvidence && t.evidenceFilePath
        ? `/api/communities/${t.communityId}/talents/${t.id}/evidence`
        : null,
    reviewedById: t.reviewedById,
    reviewReason: t.reviewReason,
    reviewedAt: t.reviewedAt,
    expiresAt: t.expiresAt,
    createdAt: t.createdAt,
    history: t.history,
  }
}

export function createMemberProfileService(
  repo: MemberProfileRepository,
  rewards: RewardsSummaryPort,
  storage: TalentEvidenceStoragePort,
  notifications: ProfileNotificationPort,
  audit: ProfileAuditPort
) {
  async function getMemberProfile(communityId: string, targetUserId: string, actor: ProfileActor) {
    const actorMembership = await repo.getActiveMembership(communityId, actor.userId)
    const msp = isMsp(actor.role)
    if (!actorMembership && !msp) {
      throw new MemberProfileError('FORBIDDEN', 'No perteneces a esta comunidad.', 403)
    }

    const target = await repo.getActiveMembership(communityId, targetUserId)
    if (!target) {
      throw new MemberProfileError('NOT_FOUND', 'Integrante no encontrado en esta comunidad.', 404)
    }

    const isSelf = actor.userId === targetUserId
    const [rewardsSummary, talents] = await Promise.all([
      rewards.getSummary(targetUserId),
      repo.listTalentsByUserInCommunity(communityId, targetUserId),
    ])

    return {
      profile: {
        userId: target.userId,
        name: target.name,
        // Privacidad C-04: email solo visible para el propio usuario o MSP; edad/género no recopilados por defecto.
        email: isSelf || msp ? target.email : null,
        isSelf,
        globalRole: target.globalRole,
        roleInCommunity: target.roleInCommunity,
        communityName: target.communityName,
        joinedAt: target.joinedAt,
        levelInfo: {
          level: rewardsSummary.level,
          points: rewardsSummary.points,
          nextLevel: rewardsSummary.nextLevel,
          remaining: rewardsSummary.remaining,
          progressPercent: rewardsSummary.progressPercent,
          thresholdsNote: LEVEL_THRESHOLDS_NOTE_C02,
        },
        badges: rewardsSummary.badges,
        talents: talents.map(t => mapTalent(t, isSelf || msp)),
      },
    }
  }

  async function declareOrRequestTalent(
    communityId: string,
    actor: ProfileActor,
    input: {
      name?: unknown
      description?: unknown
      evidenceNotes?: unknown
      requestCertification?: unknown
      file?: { buffer: Buffer; mimetype: string; size: number }
    }
  ) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership) {
      throw new MemberProfileError('FORBIDDEN', 'Debes ser integrante activo de la comunidad.', 403)
    }

    const { name, description, evidenceNotes } = validateTalentInput(
      input.name,
      input.description,
      input.evidenceNotes
    )

    const wantsCertification =
      input.requestCertification === true ||
      input.requestCertification === 'true' ||
      Boolean(input.file)

    let stored: { filePath: string; mimeType: string; fileSize: number } | null = null
    if (input.file) {
      stored = await storage.saveEvidence(input.file)
    }

    // Regla C-03: Nunca se marca CERTIFIED al llenar el formulario.
    const initialStatus: 'DECLARED' | 'PENDING_REVIEW' = wantsCertification ? 'PENDING_REVIEW' : 'DECLARED'

    try {
      const created = await repo.createTalent({
        userId: actor.userId,
        communityId,
        name,
        description,
        status: initialStatus,
        evidenceFilePath: stored?.filePath ?? null,
        evidenceMime: stored?.mimeType ?? null,
        evidenceSize: stored?.fileSize ?? null,
        evidenceNotes: evidenceNotes || null,
        historyReason:
          initialStatus === 'PENDING_REVIEW'
            ? 'Solicitud de certificación enviada para revisión MSP.'
            : 'Talento autodeclarado por el integrante.',
      })
      return mapTalent(created, true)
    } catch (err) {
      if (stored) await storage.removeEvidence(stored.filePath).catch(() => {})
      throw err
    }
  }

  async function getTalentEvidence(communityId: string, talentId: string, actor: ProfileActor) {
    const talent = await repo.findTalentById(talentId)
    if (!talent || talent.communityId !== communityId || !talent.evidenceFilePath) {
      throw new MemberProfileError('NOT_FOUND', 'Evidencia de talento no encontrada.', 404)
    }
    if (talent.userId !== actor.userId && !isMsp(actor.role)) {
      throw new MemberProfileError('FORBIDDEN', 'Solo el titular o el personal MSP pueden ver esta evidencia.', 403)
    }
    const buffer = await storage.readEvidence(talent.evidenceFilePath)
    return { buffer, mimeType: talent.evidenceMime || 'application/octet-stream' }
  }

  async function listTalentsForMsp(actor: ProfileActor, status?: string) {
    if (!isMsp(actor.role)) {
      throw new MemberProfileError('FORBIDDEN', 'Acceso exclusivo para personal ADMIN_MSP o ADMIN_TECNICO.', 403)
    }
    const rows = await repo.listTalentsForMsp(status?.trim().toUpperCase() || undefined)
    return rows.map(t => mapTalent(t, true))
  }

  async function reviewTalentMsp(
    talentId: string,
    actor: ProfileActor,
    body: { decision?: unknown; reason?: unknown }
  ) {
    // Regla C-03: Solo ADMIN_MSP / ADMIN_TECNICO puede certificar, rechazar o revocar.
    if (!isMsp(actor.role)) {
      throw new MemberProfileError(
        'FORBIDDEN',
        'Solo el personal ADMIN_MSP puede emitir, rechazar o revocar certificaciones de talentos.',
        403
      )
    }
    const talent = await repo.findTalentById(talentId)
    if (!talent) {
      throw new MemberProfileError('NOT_FOUND', 'Solicitud de talento no encontrada.', 404)
    }

    const decision = String(body.decision ?? '').toUpperCase() as TalentStatus
    if (!['CERTIFIED', 'REJECTED', 'REVOKED'].includes(decision)) {
      throw new MemberProfileError('VALIDATION_ERROR', 'Decisión inválida (CERTIFIED, REJECTED o REVOKED).', 400)
    }
    const reason = sanitizeProfileText(body.reason)
    if (reason.length < 5) {
      throw new MemberProfileError('VALIDATION_ERROR', 'Indica el motivo de la decisión (mínimo 5 caracteres).', 400)
    }

    const updated = await repo.reviewTalent(talentId, {
      fromStatus: talent.status,
      toStatus: decision,
      reviewReason: reason,
      reviewedById: actor.userId,
    })

    await audit.log({
      actorId: actor.userId,
      action: `MSP_TALENT_${decision}`,
      targetResource: 'member_talent',
      targetId: talentId,
      details: {
        userId: talent.userId,
        communityId: talent.communityId,
        previousStatus: talent.status,
        newStatus: decision,
        reason,
      },
    })

    if (talent.userId !== actor.userId) {
      await notifications.notify({
        userId: talent.userId,
        type: 'TALENT_REVIEWED',
        title: 'Actualización de certificación de talento',
        message: `Tu talento "${talent.name}" cambió a estado ${decision}. Motivo: ${reason}`,
        resourceId: talentId,
      })
    }

    return mapTalent(updated, true)
  }

  return {
    getMemberProfile,
    declareOrRequestTalent,
    getTalentEvidence,
    listTalentsForMsp,
    reviewTalentMsp,
  }
}
