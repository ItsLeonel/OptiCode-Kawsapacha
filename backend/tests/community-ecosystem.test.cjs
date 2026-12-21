'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  sanitizePlainText,
  validateThreadInput,
  ForumError,
} = require('../dist/modules/forum/domain/forum-rules')
const { createForumService } = require('../dist/modules/forum/application/forum.service')
const { createExperienceService } = require('../dist/modules/experiences/application/experience.service')
const { createCommunityEventService } = require('../dist/modules/community-events/application/community-event.service')
const { createKnowledgeService } = require('../dist/modules/community-knowledge/application/knowledge.service')
const { computeCommunityRanking } = require('../dist/modules/community-ranking/domain/ranking-rules')
const { createMemberProfileService } = require('../dist/modules/member-profiles/application/member-profile.service')

test('Foro: sanitiza XSS, aísla comunidades y audita moderación con notificación real', async () => {
  const clean = sanitizePlainText('<script>alert(1)</script>Hola <b>huerto</b>')
  assert.equal(clean, 'alert(1)Hola huerto')
  assert.throws(() => validateThreadInput('ab', 'muy corto'), ForumError)

  const audits = []
  const notifs = []
  const threads = []
  const reports = []

  const repo = {
    async getActiveMembership(cid, uid) {
      if (cid === 'c1' && uid === 'u-resp') return { roleInCommunity: 'RESPONSABLE' }
      if (cid === 'c1' && uid === 'u-part') return { roleInCommunity: 'PARTICIPANTE' }
      return null
    },
    async countRecentThreadsByAuthor() { return 0 },
    async countRecentRepliesByAuthor() { return 0 },
    async listThreads() { return { items: threads, total: threads.length } },
    async createThread(data) {
      const t = { id: 't1', ...data, status: 'OPEN', moderationNote: null, moderatedById: null, moderatedAt: null, isDeleted: false, lastActivityAt: new Date(), createdAt: new Date(), updatedAt: new Date(), author: { id: data.authorId, name: 'Integrante', role: 'USUARIO' }, replyCount: 0 }
      threads.push(t)
      return t
    },
    async findThreadById(cid, tid) { return threads.find(t => t.id === tid && t.communityId === cid) ?? null },
    async updateThreadStatus(tid, data) {
      const t = threads.find(x => x.id === tid)
      t.status = data.status
      t.moderationNote = data.moderationNote
      return t
    },
    async createReport(data) {
      const r = { id: 'r1', ...data, status: 'PENDING', resolutionNote: null, resolvedById: null, resolvedAt: null, createdAt: new Date(), reporter: { id: data.reporterId, name: 'Integrante', role: 'USUARIO' } }
      reports.push(r)
      return r
    },
    async findReportById(rid) { return reports.find(r => r.id === rid) ?? null },
    async resolveReport(rid, data) {
      const r = reports.find(x => x.id === rid)
      r.status = data.status
      r.resolutionNote = data.resolutionNote
      return r
    },
  }

  const service = createForumService(
    repo,
    { notify: async n => notifs.push(n) },
    { log: async a => audits.push(a) }
  )

  // Usuario externo recibe 403
  await assert.rejects(
    () => service.listThreads('c1', { userId: 'u-outsider', role: 'USUARIO' }, {}),
    err => err.code === 'FORBIDDEN' && err.statusCode === 403
  )

  // Participante publica tema y lo reporta
  const created = await service.createThread('c1', { userId: 'u-part', role: 'USUARIO' }, {
    title: 'Consulta sobre riego',
    content: '¿Cada cuántos días recomiendan regar la manzanilla en la Sierra?',
    category: 'CONSULTA',
  })
  assert.equal(created.title, 'Consulta sobre riego')

  const rep = await service.createReport('c1', { userId: 'u-part', role: 'USUARIO' }, {
    targetType: 'THREAD',
    threadId: created.id,
    reason: 'Contenido duplicado en la comunidad',
  })

  // Participante NO puede resolver reportes
  await assert.rejects(
    () => service.resolveReport(rep.id, { userId: 'u-part', role: 'USUARIO' }, { decision: 'RESOLVED_HIDDEN', resolutionNote: 'ocultar', expectedCommunityId: 'c1' }),
    err => err.code === 'FORBIDDEN'
  )

  // Responsable resuelve y oculta -> queda auditado y notificado
  const resolved = await service.resolveReport(rep.id, { userId: 'u-resp', role: 'USUARIO' }, {
    decision: 'RESOLVED_HIDDEN',
    resolutionNote: 'Ocultado por duplicado',
    expectedCommunityId: 'c1',
  })
  assert.equal(resolved.status, 'RESOLVED_HIDDEN')
  assert.equal(threads[0].status, 'HIDDEN')
  assert.equal(audits.length, 1)
  assert.equal(notifs.length, 1)
})

test('Experiencias: fotos privadas protegidas y cero otorgamiento de puntos agrícolas', async () => {
  const repo = {
    async getActiveMembership(cid, uid) {
      return cid === 'c1' && uid === 'u1' ? { roleInCommunity: 'PARTICIPANTE' } : null
    },
    async createExperience(data) {
      return {
        id: 'exp1',
        ...data,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        author: { id: 'u1', name: 'Ana', role: 'USUARIO' },
        photos: data.photos.map((p, i) => ({ id: `p${i}`, experienceId: 'exp1', ...p, createdAt: new Date() })),
      }
    },
    async findPhotoById() {
      return { id: 'p0', experienceId: 'exp1', filePath: 'a.jpg', mimeType: 'image/jpeg', fileSize: 100, caption: '', createdAt: new Date() }
    },
  }
  const storage = {
    async savePrivatePhoto() { return { filePath: 'a.jpg', mimeType: 'image/jpeg', fileSize: 100 } },
    async readPrivatePhoto() { return Buffer.from('img') },
    async removePrivatePhoto() {},
  }

  const service = createExperienceService(repo, storage)
  const exp = await service.createExperience('c1', { userId: 'u1', role: 'USUARIO' }, {
    title: 'Cosecha comunitaria',
    content: 'Compartimos nuestra primera cosecha de toronjil y hierbaluisa.',
    files: [{ buffer: Buffer.from('fake'), mimetype: 'image/jpeg', size: 100 }],
  })
  assert.equal(exp.awardsAgriculturalPoints, false)
  assert.match(exp.photos[0].authorizedUrl, /\/api\/communities\/c1\/experiences\/exp1\/photos\/p0/)

  // Externo NO puede leer la foto privada
  await assert.rejects(
    () => service.getAuthorizedPhoto('c1', 'exp1', 'p0', { userId: 'u-ext', role: 'USUARIO' }),
    err => err.code === 'FORBIDDEN' && err.statusCode === 403
  )
})

test('Eventos: solo RESPONSABLE crea/cancela eventos locales', async () => {
  const repo = {
    async getCommunityContext(cid, uid) {
      if (cid !== 'c1') return null
      return { communityProvince: 'Pichincha', membershipRole: uid === 'u-resp' ? 'RESPONSABLE' : 'PARTICIPANTE' }
    },
    async listActiveMemberIds() { return ['u-resp', 'u-part'] },
    async createLocalEvent(data) { return { id: 'ev1', ...data, status: 'SCHEDULED', cancelledReason: null, createdAt: new Date(), updatedAt: new Date(), createdBy: { id: 'u-resp', name: 'Resp' }, interestCount: 0, userInterested: false } },
  }
  const notifs = []
  const service = createCommunityEventService(repo, { notify: async n => notifs.push(n) })

  await assert.rejects(
    () => service.createLocalEvent('c1', { userId: 'u-part', role: 'USUARIO' }, { title: 'Minga', startsAt: '2026-12-20T10:00:00Z' }),
    err => err.code === 'FORBIDDEN'
  )

  const ev = await service.createLocalEvent('c1', { userId: 'u-resp', role: 'USUARIO' }, {
    title: 'Minga de siembra',
    startsAt: '2026-12-20T10:00:00Z',
    province: 'Pichincha',
  })
  assert.equal(ev.title, 'Minga de siembra')
  assert.equal(notifs.length, 1)
})

test('Saberes: proponer nunca marca MSP_VALIDATED sin decisión real de ADMIN_MSP', async () => {
  const entries = []
  const repo = {
    async getActiveMembership() { return { roleInCommunity: 'PARTICIPANTE' } },
    async createKnowledge(data) {
      const k = { id: 'k1', ...data, reviewStatus: 'PENDING_REVIEW', reviewedById: null, reviewNote: null, reviewedAt: null, isDeleted: false, createdAt: new Date(), updatedAt: new Date(), author: { id: data.authorId, name: 'Luis', role: 'USUARIO' } }
      entries.push(k)
      return k
    },
    async findById(id) { return entries.find(e => e.id === id) ?? null },
    async reviewKnowledge(id, data) {
      const k = entries.find(e => e.id === id)
      Object.assign(k, data)
      return k
    },
  }
  const service = createKnowledgeService(repo, { notify: async () => {} }, { log: async () => {} })

  const proposed = await service.proposeKnowledge('c1', { userId: 'u1', role: 'USUARIO' }, {
    title: 'Secado a la sombra',
    summary: 'Procedimiento tradicional para secar hojas medicinales sin sol directo.',
    content: 'Colgar las plantas limpias en un lugar ventilado y bajo sombra entre 10 y 15 días.',
    source: 'Lineamientos MSP 2017 p. 50',
    originType: 'MSP_VALIDATED', // intento malicioso desde cliente
  })
  assert.notEqual(proposed.originType, 'MSP_VALIDATED')
  assert.equal(proposed.reviewStatus, 'PENDING_REVIEW')

  await assert.rejects(
    () => service.reviewKnowledgeMsp('k1', { userId: 'u1', role: 'USUARIO' }, { decision: 'VALIDATED' }),
    err => err.code === 'FORBIDDEN'
  )

  const validated = await service.reviewKnowledgeMsp('k1', { userId: 'msp1', role: 'ADMIN_MSP' }, {
    decision: 'VALIDATED',
    reviewNote: 'Conforme a lineamientos MSP.',
  })
  assert.equal(validated.originType, 'MSP_VALIDATED')
  assert.equal(validated.reviewStatus, 'VALIDATED')
})

test('Ranking C-01: excluye PENDING, desempata determinísticamente y refleja reversión de puntos', () => {
  const base = [
    { communityId: 'c-pending', name: 'Pendiente', province: 'Pichincha', type: 'barrial', status: 'PENDING', createdAt: new Date('2026-01-01'), activeMembersCount: 3, gardensCount: 1, netPoints: 999, validatedActivitiesCount: 50 },
    { communityId: 'c-b', name: 'Comunidad B', province: 'Pichincha', type: 'barrial', status: 'APPROVED', createdAt: new Date('2026-02-01'), activeMembersCount: 4, gardensCount: 1, netPoints: 100, validatedActivitiesCount: 5 },
    { communityId: 'c-a', name: 'Comunidad A', province: 'Pichincha', type: 'barrial', status: 'APPROVED', createdAt: new Date('2026-01-15'), activeMembersCount: 2, gardensCount: 1, netPoints: 100, validatedActivitiesCount: 5 },
  ]
  const r1 = computeCommunityRanking(base, 'total')
  assert.equal(r1.length, 2) // PENDING excluida
  assert.equal(r1[0].communityId, 'c-a') // desempate por antigüedad
  assert.equal(r1[1].communityId, 'c-b')

  // Simular reversión de -40 puntos en c-a -> baja a segundo lugar
  const afterReversal = base.map(c => c.communityId === 'c-a' ? { ...c, netPoints: 60 } : c)
  const r2 = computeCommunityRanking(afterReversal, 'total')
  assert.equal(r2[0].communityId, 'c-b')
  assert.equal(r2[1].communityId, 'c-a')
})

test('Perfiles y Talentos C-03/C-04: protege privacidad, impide autocertificación y registra historial MSP', async () => {
  const talents = []
  const repo = {
    async getActiveMembership(cid, uid) {
      if (cid !== 'c1') return null
      if (uid === 'u1') return { userId: 'u1', name: 'María', email: 'maria@test.ec', globalRole: 'USUARIO', roleInCommunity: 'RESPONSABLE', joinedAt: new Date(), communityName: 'Inti' }
      if (uid === 'u2') return { userId: 'u2', name: 'Carlos', email: 'carlos@test.ec', globalRole: 'USUARIO', roleInCommunity: 'PARTICIPANTE', joinedAt: new Date(), communityName: 'Inti' }
      return null
    },
    async listTalentsByUserInCommunity() { return talents },
    async createTalent(data) {
      const t = { id: 'tal1', ...data, reviewedById: null, reviewReason: null, reviewedAt: null, expiresAt: null, createdAt: new Date(), updatedAt: new Date(), history: [{ id: 'h1', actorId: data.userId, fromStatus: 'NONE', toStatus: data.status, reason: data.historyReason, createdAt: new Date() }] }
      talents.push(t)
      return t
    },
    async findTalentById(id) { return talents.find(t => t.id === id) ?? null },
    async reviewTalent(id, data) {
      const t = talents.find(x => x.id === id)
      t.status = data.toStatus
      t.reviewReason = data.reviewReason
      t.history.unshift({ id: `h${t.history.length + 1}`, actorId: data.reviewedById, fromStatus: data.fromStatus, toStatus: data.toStatus, reason: data.reviewReason, createdAt: new Date() })
      return t
    },
  }

  const service = createMemberProfileService(
    repo,
    { getSummary: async () => ({ points: 120, level: 'Oficial', nextLevel: 'Maestro', remaining: 180, progressPercent: 10, badges: [] }) },
    { saveEvidence: async () => ({ filePath: 'ev.pdf', mimeType: 'application/pdf', fileSize: 10 }), readEvidence: async () => Buffer.from('pdf'), removeEvidence: async () => {} },
    { notify: async () => {} },
    { log: async () => {} }
  )

  // Tercero no ve email privado (C-04)
  const thirdPartyView = await service.getMemberProfile('c1', 'u1', { userId: 'u2', role: 'USUARIO' })
  assert.equal(thirdPartyView.profile.email, null)
  assert.equal(thirdPartyView.profile.levelInfo.level, 'Oficial')

  // Declarar talento no lo certifica
  const declared = await service.declareOrRequestTalent('c1', { userId: 'u1', role: 'USUARIO' }, {
    name: 'Herbolaria andina',
    requestCertification: true,
  })
  assert.equal(declared.status, 'PENDING_REVIEW')
  assert.equal(declared.isCertified, false)

  // RESPONSABLE comunitario NO puede autocertificarse (403)
  await assert.rejects(
    () => service.reviewTalentMsp(declared.id, { userId: 'u1', role: 'USUARIO' }, { decision: 'CERTIFIED', reason: 'autoaprobacion' }),
    err => err.code === 'FORBIDDEN' && err.statusCode === 403
  )

  // ADMIN_MSP certifica y luego revoca con trazabilidad
  const cert = await service.reviewTalentMsp(declared.id, { userId: 'msp1', role: 'ADMIN_MSP' }, {
    decision: 'CERTIFIED',
    reason: 'Evidencia validada por Dirección de Salud Intercultural.',
  })
  assert.equal(cert.isCertified, true)
  const revoked = await service.reviewTalentMsp(declared.id, { userId: 'msp1', role: 'ADMIN_MSP' }, {
    decision: 'REVOKED',
    reason: 'Actualización de vigencia solicitada.',
  })
  assert.equal(revoked.status, 'REVOKED')
  assert.equal(revoked.history.length, 3)
})
