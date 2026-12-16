import {
  KNOWLEDGE_HEALTH_DISCLAIMER,
  KnowledgeError,
  normalizeKnowledgeCategory,
  normalizeProposedOrigin,
  sanitizeKnowledgeText,
  validateKnowledgeInput,
} from '../domain/knowledge-rules'
import type {
  KnowledgeAuditPort,
  KnowledgeNotificationPort,
  KnowledgeRepository,
} from './ports/knowledge.repository'

export interface KnowledgeActor {
  userId: string
  role: string
}

function isMsp(role: string) {
  return role === 'ADMIN_MSP' || role === 'ADMIN_TECNICO'
}

export function createKnowledgeService(
  repo: KnowledgeRepository,
  notifications: KnowledgeNotificationPort,
  audit: KnowledgeAuditPort
) {
  async function assertAccess(communityId: string, actor: KnowledgeActor) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership && !isMsp(actor.role)) {
      throw new KnowledgeError('FORBIDDEN', 'No perteneces a esta comunidad.', 403)
    }
    return { membership, isModerator: isMsp(actor.role) || membership?.roleInCommunity === 'RESPONSABLE' }
  }

  async function listKnowledge(
    communityId: string,
    actor: KnowledgeActor,
    query: { q?: string; category?: string; reviewStatus?: string }
  ) {
    await assertAccess(communityId, actor)
    const [communityEntries, mspResources] = await Promise.all([
      repo.listCommunityKnowledge({
        communityId,
        q: query.q?.trim() || undefined,
        category: query.category?.trim().toUpperCase() || undefined,
        reviewStatus: query.reviewStatus?.trim().toUpperCase() || undefined,
      }),
      repo.listPublishedMspResources(query.q?.trim() || undefined),
    ])

    return {
      disclaimer: KNOWLEDGE_HEALTH_DISCLAIMER,
      communityEntries,
      mspResources: mspResources.map(r => ({
        ...r,
        originType: 'MSP_VALIDATED',
        reviewStatus: 'VALIDATED',
        source: 'Ministerio de Salud Pública del Ecuador (MSP)',
      })),
    }
  }

  async function proposeKnowledge(
    communityId: string,
    actor: KnowledgeActor,
    body: Record<string, unknown>
  ) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership) {
      throw new KnowledgeError('FORBIDDEN', 'Solo integrantes activos pueden proponer saberes.', 403)
    }
    const validated = validateKnowledgeInput(body)
    const category = normalizeKnowledgeCategory(body.category)
    const originType = normalizeProposedOrigin(body.originType)

    return repo.createKnowledge({
      communityId,
      authorId: actor.userId,
      ...validated,
      category,
      originType,
    })
  }

  async function updateKnowledge(
    communityId: string,
    id: string,
    actor: KnowledgeActor,
    body: Record<string, unknown>
  ) {
    await assertAccess(communityId, actor)
    const existing = await repo.findById(id)
    if (!existing || existing.isDeleted || existing.communityId !== communityId) {
      throw new KnowledgeError('NOT_FOUND', 'Saber comunitario no encontrado.', 404)
    }
    if (existing.authorId !== actor.userId) {
      throw new KnowledgeError('FORBIDDEN', 'Solo el autor puede editar su propuesta de saber.', 403)
    }
    const validated = validateKnowledgeInput({
      title: body.title ?? existing.title,
      summary: body.summary ?? existing.summary,
      content: body.content ?? existing.content,
      source: body.source ?? existing.source,
    })
    const category = body.category ? normalizeKnowledgeCategory(body.category) : (existing.category as any)
    // Si edita una entrada previamente validada o con correcciones, vuelve a PENDING_REVIEW.
    return repo.updateKnowledge(id, {
      ...validated,
      category,
      reviewStatus: 'PENDING_REVIEW',
    })
  }

  async function deleteKnowledge(communityId: string, id: string, actor: KnowledgeActor) {
    const { isModerator } = await assertAccess(communityId, actor)
    const existing = await repo.findById(id)
    if (!existing || existing.isDeleted || existing.communityId !== communityId) {
      throw new KnowledgeError('NOT_FOUND', 'Saber comunitario no encontrado.', 404)
    }
    if (existing.authorId !== actor.userId && !isModerator) {
      throw new KnowledgeError('FORBIDDEN', 'No tienes permisos para eliminar este saber.', 403)
    }
    await repo.softDeleteKnowledge(id)
  }

  async function listProposalsForMsp(actor: KnowledgeActor, status?: string) {
    if (!isMsp(actor.role)) {
      throw new KnowledgeError('FORBIDDEN', 'Acceso exclusivo para personal ADMIN_MSP o ADMIN_TECNICO.', 403)
    }
    return repo.listProposalsForMsp(status?.trim().toUpperCase() || undefined)
  }

  async function reviewKnowledgeMsp(
    id: string,
    actor: KnowledgeActor,
    body: { decision?: unknown; reviewNote?: unknown }
  ) {
    if (!isMsp(actor.role)) {
      throw new KnowledgeError('FORBIDDEN', 'Solo el personal MSP puede validar o rechazar saberes.', 403)
    }
    const existing = await repo.findById(id)
    if (!existing || existing.isDeleted) {
      throw new KnowledgeError('NOT_FOUND', 'Propuesta de saber no encontrada.', 404)
    }
    const decision = String(body.decision ?? '').toUpperCase()
    if (!['VALIDATED', 'NEEDS_CHANGES', 'REJECTED'].includes(decision)) {
      throw new KnowledgeError('VALIDATION_ERROR', 'Decisión inválida (VALIDATED, NEEDS_CHANGES o REJECTED).', 400)
    }
    const reviewNote = sanitizeKnowledgeText(body.reviewNote)
    if (decision !== 'VALIDATED' && reviewNote.length < 5) {
      throw new KnowledgeError('VALIDATION_ERROR', 'Indica una observación clara (mínimo 5 caracteres).', 400)
    }

    const updated = await repo.reviewKnowledge(id, {
      reviewStatus: decision as 'VALIDATED' | 'NEEDS_CHANGES' | 'REJECTED',
      originType: decision === 'VALIDATED' ? 'MSP_VALIDATED' : existing.originType,
      reviewNote: reviewNote || 'Validado por el equipo MSP.',
      reviewedById: actor.userId,
    })

    await audit.log({
      actorId: actor.userId,
      action: 'MSP_REVIEW_KNOWLEDGE',
      targetResource: 'community_knowledge',
      targetId: id,
      details: { communityId: existing.communityId, decision, reviewNote },
    })

    if (existing.authorId !== actor.userId) {
      await notifications.notify({
        userId: existing.authorId,
        type: 'KNOWLEDGE_REVIEWED',
        title: 'Revisión MSP de tu saber comunitario',
        message: `Tu publicación "${existing.title}" fue marcada como ${decision}. ${reviewNote}`,
        resourceId: id,
      })
    }

    return updated
  }

  return {
    listKnowledge,
    proposeKnowledge,
    updateKnowledge,
    deleteKnowledge,
    listProposalsForMsp,
    reviewKnowledgeMsp,
  }
}
