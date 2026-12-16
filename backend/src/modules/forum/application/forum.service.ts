import {
  FORUM_PARTICIPATION_RULES_C11,
  ForumError,
  isMspRole,
  normalizeForumCategory,
  validateModerationReason,
  validateReplyInput,
  validateThreadInput,
  type ForumReportStatus,
  type ForumThreadStatus,
} from '../domain/forum-rules'
import type {
  ForumAuditPort,
  ForumNotificationPort,
  ForumRepository,
} from './ports/forum.repository'

export interface ForumActor {
  userId: string
  role: string
}

const THREAD_SPAM_WINDOW_MS = 10 * 60 * 1000
const THREAD_SPAM_MAX = 5
const REPLY_SPAM_WINDOW_MS = 60 * 1000
const REPLY_SPAM_MAX = 8

export function createForumService(
  repo: ForumRepository,
  notifications: ForumNotificationPort,
  audit: ForumAuditPort
) {
  async function assertCommunityAccess(communityId: string, actor: ForumActor) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    const msp = isMspRole(actor.role)
    if (!membership && !msp) {
      throw new ForumError('FORBIDDEN', 'No perteneces a esta comunidad.', 403)
    }
    const isModerator = msp || membership?.roleInCommunity === 'RESPONSABLE'
    return { membership, msp, isModerator }
  }

  async function listThreads(
    communityId: string,
    actor: ForumActor,
    query: { q?: string; category?: string; status?: string; page?: number; limit?: number }
  ) {
    const { isModerator } = await assertCommunityAccess(communityId, actor)
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 20))
    const result = await repo.listThreads({
      communityId,
      q: query.q?.trim() || undefined,
      category: query.category?.trim().toUpperCase() || undefined,
      status: query.status?.trim().toUpperCase() || undefined,
      includeHidden: isModerator,
      page,
      limit,
    })
    return {
      ...result,
      page,
      limit,
      rules: FORUM_PARTICIPATION_RULES_C11,
      canModerate: isModerator,
    }
  }

  async function createThread(
    communityId: string,
    actor: ForumActor,
    input: { title?: unknown; content?: unknown; category?: unknown }
  ) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership) {
      throw new ForumError('FORBIDDEN', 'Debes ser integrante activo de la comunidad para crear temas.', 403)
    }
    const { title, content } = validateThreadInput(input.title, input.content)
    const category = normalizeForumCategory(input.category)

    const recent = await repo.countRecentThreadsByAuthor(
      communityId,
      actor.userId,
      new Date(Date.now() - THREAD_SPAM_WINDOW_MS)
    )
    if (recent >= THREAD_SPAM_MAX) {
      throw new ForumError('RATE_LIMITED', 'Has creado demasiados temas en poco tiempo. Espera unos minutos.', 429)
    }

    return repo.createThread({
      communityId,
      authorId: actor.userId,
      title,
      content,
      category,
    })
  }

  async function getThreadDetail(
    communityId: string,
    threadId: string,
    actor: ForumActor,
    query: { page?: number; limit?: number }
  ) {
    const { isModerator } = await assertCommunityAccess(communityId, actor)
    const thread = await repo.findThreadById(communityId, threadId)
    if (!thread || thread.isDeleted || (thread.status === 'HIDDEN' && !isModerator)) {
      throw new ForumError('NOT_FOUND', 'Tema de foro no encontrado.', 404)
    }
    const page = Math.max(1, Number(query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 30))
    const replies = await repo.listReplies({
      threadId,
      includeHidden: isModerator,
      page,
      limit,
    })
    return { thread, replies: replies.items, totalReplies: replies.total, page, limit, canModerate: isModerator }
  }

  async function updateThread(
    communityId: string,
    threadId: string,
    actor: ForumActor,
    input: { title?: unknown; content?: unknown; category?: unknown }
  ) {
    await assertCommunityAccess(communityId, actor)
    const thread = await repo.findThreadById(communityId, threadId)
    if (!thread || thread.isDeleted) {
      throw new ForumError('NOT_FOUND', 'Tema de foro no encontrado.', 404)
    }
    if (thread.authorId !== actor.userId) {
      throw new ForumError('FORBIDDEN', 'Solo el autor puede editar el contenido del tema.', 403)
    }
    if (thread.status !== 'OPEN') {
      throw new ForumError('CONFLICT', 'No se puede editar un tema cerrado u oculto.', 409)
    }
    const { title, content } = validateThreadInput(input.title ?? thread.title, input.content ?? thread.content)
    const category = input.category ? normalizeForumCategory(input.category) : (thread.category as any)
    return repo.updateThreadContent(threadId, { title, content, category })
  }

  async function moderateThread(
    communityId: string,
    threadId: string,
    actor: ForumActor,
    input: { status?: unknown; reason?: unknown }
  ) {
    const { isModerator } = await assertCommunityAccess(communityId, actor)
    if (!isModerator) {
      throw new ForumError('FORBIDDEN', 'Solo el Responsable de la comunidad o el MSP pueden moderar temas.', 403)
    }
    const thread = await repo.findThreadById(communityId, threadId)
    if (!thread || thread.isDeleted) {
      throw new ForumError('NOT_FOUND', 'Tema de foro no encontrado.', 404)
    }
    const status = String(input.status ?? '').toUpperCase() as ForumThreadStatus
    if (!['OPEN', 'CLOSED', 'HIDDEN'].includes(status)) {
      throw new ForumError('VALIDATION_ERROR', 'Estado de moderación inválido (OPEN, CLOSED o HIDDEN).', 400)
    }
    const reason = validateModerationReason(input.reason, 4)
    const updated = await repo.updateThreadStatus(threadId, {
      status,
      moderationNote: reason,
      moderatedById: actor.userId,
    })

    await audit.log({
      actorId: actor.userId,
      action: 'FORUM_MODERATE_THREAD',
      targetResource: 'forum_thread',
      targetId: threadId,
      details: { communityId, previousStatus: thread.status, newStatus: status, reason },
    })

    if (thread.authorId !== actor.userId) {
      await notifications.notify({
        userId: thread.authorId,
        type: 'FORUM_MODERATION',
        title: 'Actualización de moderación en tu tema del foro',
        message: `Tu tema "${thread.title}" cambió a estado ${status}. Motivo: ${reason}`,
        resourceId: threadId,
      })
    }
    return updated
  }

  async function deleteThread(communityId: string, threadId: string, actor: ForumActor) {
    const { isModerator } = await assertCommunityAccess(communityId, actor)
    const thread = await repo.findThreadById(communityId, threadId)
    if (!thread || thread.isDeleted) {
      throw new ForumError('NOT_FOUND', 'Tema de foro no encontrado.', 404)
    }
    if (thread.authorId !== actor.userId && !isModerator) {
      throw new ForumError('FORBIDDEN', 'No tienes permisos para eliminar este tema.', 403)
    }
    await repo.softDeleteThread(threadId, actor.userId)
    if (thread.authorId !== actor.userId) {
      await audit.log({
        actorId: actor.userId,
        action: 'FORUM_DELETE_THREAD',
        targetResource: 'forum_thread',
        targetId: threadId,
        details: { communityId },
      })
    }
  }

  async function createReply(
    communityId: string,
    threadId: string,
    actor: ForumActor,
    input: { content?: unknown }
  ) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership) {
      throw new ForumError('FORBIDDEN', 'Debes ser integrante activo de la comunidad para responder.', 403)
    }
    const thread = await repo.findThreadById(communityId, threadId)
    if (!thread || thread.isDeleted || thread.status === 'HIDDEN') {
      throw new ForumError('NOT_FOUND', 'Tema de foro no encontrado.', 404)
    }
    if (thread.status === 'CLOSED') {
      throw new ForumError('CONFLICT', 'Esta conversación está cerrada y no admite nuevas respuestas.', 409)
    }
    const content = validateReplyInput(input.content)

    const recent = await repo.countRecentRepliesByAuthor(
      threadId,
      actor.userId,
      new Date(Date.now() - REPLY_SPAM_WINDOW_MS)
    )
    if (recent >= REPLY_SPAM_MAX) {
      throw new ForumError('RATE_LIMITED', 'Estás respondiendo demasiado rápido. Espera un momento.', 429)
    }

    const reply = await repo.createReply({ threadId, authorId: actor.userId, content })
    if (thread.authorId !== actor.userId) {
      await notifications.notify({
        userId: thread.authorId,
        type: 'FORUM_REPLY',
        title: 'Nueva respuesta en tu tema del foro',
        message: `${reply.author.name} respondió en "${thread.title}".`,
        resourceId: threadId,
      })
    }
    return reply
  }

  async function updateReply(
    communityId: string,
    replyId: string,
    actor: ForumActor,
    input: { content?: unknown }
  ) {
    await assertCommunityAccess(communityId, actor)
    const reply = await repo.findReplyById(replyId)
    if (!reply || reply.isDeleted || reply.communityId !== communityId) {
      throw new ForumError('NOT_FOUND', 'Respuesta no encontrada.', 404)
    }
    if (reply.authorId !== actor.userId) {
      throw new ForumError('FORBIDDEN', 'Solo el autor puede editar su respuesta.', 403)
    }
    const content = validateReplyInput(input.content)
    return repo.updateReplyContent(replyId, content)
  }

  async function deleteReply(communityId: string, replyId: string, actor: ForumActor) {
    const { isModerator } = await assertCommunityAccess(communityId, actor)
    const reply = await repo.findReplyById(replyId)
    if (!reply || reply.isDeleted || reply.communityId !== communityId) {
      throw new ForumError('NOT_FOUND', 'Respuesta no encontrada.', 404)
    }
    if (reply.authorId !== actor.userId && !isModerator) {
      throw new ForumError('FORBIDDEN', 'No tienes permisos para eliminar esta respuesta.', 403)
    }
    await repo.softDeleteReply(replyId, actor.userId)
  }

  async function createReport(
    communityId: string,
    actor: ForumActor,
    input: { targetType?: unknown; threadId?: unknown; replyId?: unknown; reason?: unknown }
  ) {
    const membership = await repo.getActiveMembership(communityId, actor.userId)
    if (!membership) {
      throw new ForumError('FORBIDDEN', 'Solo integrantes de la comunidad pueden reportar contenido.', 403)
    }
    const targetType = String(input.targetType ?? '').toUpperCase()
    if (targetType !== 'THREAD' && targetType !== 'REPLY') {
      throw new ForumError('VALIDATION_ERROR', 'Tipo de reporte inválido (THREAD o REPLY).', 400)
    }
    const reason = validateModerationReason(input.reason, 5)
    let threadId: string | null = null
    let replyId: string | null = null

    if (targetType === 'THREAD') {
      const id = String(input.threadId ?? '')
      const thread = await repo.findThreadById(communityId, id)
      if (!thread || thread.isDeleted) {
        throw new ForumError('NOT_FOUND', 'El tema reportado no existe en esta comunidad.', 404)
      }
      threadId = thread.id
    } else {
      const id = String(input.replyId ?? '')
      const reply = await repo.findReplyById(id)
      if (!reply || reply.isDeleted || reply.communityId !== communityId) {
        throw new ForumError('NOT_FOUND', 'La respuesta reportada no existe en esta comunidad.', 404)
      }
      replyId = reply.id
      threadId = reply.threadId
    }

    return repo.createReport({
      communityId,
      targetType,
      threadId,
      replyId,
      reporterId: actor.userId,
      reason,
    })
  }

  async function listCommunityReports(communityId: string, actor: ForumActor, status?: string) {
    const { isModerator } = await assertCommunityAccess(communityId, actor)
    if (!isModerator) {
      throw new ForumError('FORBIDDEN', 'Solo el Responsable comunitario o el MSP pueden revisar reportes.', 403)
    }
    return repo.listCommunityReports(communityId, status?.trim().toUpperCase() || undefined)
  }

  async function listMspReports(actor: ForumActor, status?: string) {
    if (!isMspRole(actor.role)) {
      throw new ForumError('FORBIDDEN', 'Acceso exclusivo para personal ADMIN_MSP o ADMIN_TECNICO.', 403)
    }
    return repo.listMspReports(status?.trim().toUpperCase() || undefined)
  }

  async function resolveReport(
    reportId: string,
    actor: ForumActor,
    input: { decision?: unknown; resolutionNote?: unknown; expectedCommunityId?: string }
  ) {
    const report = await repo.findReportById(reportId)
    if (!report) {
      throw new ForumError('NOT_FOUND', 'Reporte no encontrado.', 404)
    }
    if (input.expectedCommunityId && report.communityId !== input.expectedCommunityId) {
      throw new ForumError('FORBIDDEN', 'El reporte no pertenece a esta comunidad.', 403)
    }

    const msp = isMspRole(actor.role)
    const membership = await repo.getActiveMembership(report.communityId, actor.userId)
    const isResponsable = membership?.roleInCommunity === 'RESPONSABLE'
    if (!msp && !isResponsable) {
      throw new ForumError('FORBIDDEN', 'No tienes permisos para resolver este reporte.', 403)
    }

    const decision = String(input.decision ?? '').toUpperCase() as ForumReportStatus
    if (!['RESOLVED_HIDDEN', 'DISMISSED', 'ESCALATED_MSP'].includes(decision)) {
      throw new ForumError(
        'VALIDATION_ERROR',
        'Decisión inválida (RESOLVED_HIDDEN, DISMISSED o ESCALATED_MSP).',
        400
      )
    }
    const resolutionNote = validateModerationReason(input.resolutionNote, 4)

    if (decision === 'RESOLVED_HIDDEN') {
      if (report.targetType === 'THREAD' && report.threadId) {
        await repo.updateThreadStatus(report.threadId, {
          status: 'HIDDEN',
          moderationNote: resolutionNote,
          moderatedById: actor.userId,
        })
      } else if (report.targetType === 'REPLY' && report.replyId) {
        await repo.updateReplyStatus(report.replyId, {
          status: 'HIDDEN',
          moderationNote: resolutionNote,
          moderatedById: actor.userId,
        })
      }
    }

    const resolved = await repo.resolveReport(reportId, {
      status: decision,
      resolutionNote,
      resolvedById: actor.userId,
    })

    await audit.log({
      actorId: actor.userId,
      action: 'FORUM_RESOLVE_REPORT',
      targetResource: 'forum_report',
      targetId: reportId,
      details: {
        communityId: report.communityId,
        decision,
        resolutionNote,
        viaMsp: msp,
      },
    })

    if (report.reporterId !== actor.userId) {
      await notifications.notify({
        userId: report.reporterId,
        type: 'FORUM_REPORT_RESOLVED',
        title: 'Tu reporte del foro fue atendido',
        message: `Resolución: ${decision}. Nota: ${resolutionNote}`,
        resourceId: report.threadId ?? report.id,
      })
    }

    return resolved
  }

  return {
    listThreads,
    createThread,
    getThreadDetail,
    updateThread,
    moderateThread,
    deleteThread,
    createReply,
    updateReply,
    deleteReply,
    createReport,
    listCommunityReports,
    listMspReports,
    resolveReport,
  }
}
