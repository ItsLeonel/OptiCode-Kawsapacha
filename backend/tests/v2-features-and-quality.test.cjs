'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { prepareDatabase } = require('./setup-db.cjs')

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5N8AAAAASUVORK5CYII=',
  'base64'
)

test('Kawsapacha V2: consentimientos, plant_bath, horas trabajadas, retos, bodega, mapa y seguridad', async t => {
  const database = await prepareDatabase({ verifyUpgrade: false })
  process.env.DATABASE_URL = database.databaseUrl
  process.env.UPLOADS_DIR = database.uploads
  process.env.JWT_SECRET = 'isolated-v2-test-secret-not-for-production'
  process.env.AUTH_RATE_LIMIT_MAX = '100'

  const app = require('../dist/app').default
  const { prisma } = require('../dist/infrastructure/database/prisma')
  const { createRateLimiter } = require('../dist/shared/middlewares/rate-limit.middleware')
  const { reviewActivity } = require('../dist/modules/administration/admin-msp.module')
  const { calculateDayLunarInfo } = require('../dist/modules/lunar-calendar/application/lunar-calendar.service')

  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  t.after(async () => {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    await prisma.$disconnect()
  })

  async function call(endpoint, token, body, method = 'POST') {
    const response = await fetch(base + endpoint, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body instanceof FormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    })
    let json = null
    try { json = await response.json() } catch { json = null }
    return { status: response.status, json, headers: response.headers }
  }

  let owner, outsider, mspAdmin, community, garden, species, plant

  await t.test('healthcheck reporta BD y almacenamiento accesibles', async () => {
    const res = await call('/api/health', null, undefined, 'GET')
    assert.equal(res.status, 200)
    assert.equal(res.json.status, 'ok')
    assert.equal(res.json.db, 'connected')
    assert.equal(res.json.storage, 'accessible')
    assert.equal(typeof res.json.uptimeSeconds, 'number')
  })

  await t.test('JSON malformado devuelve 400 INVALID_JSON con mensaje claro', async () => {
    const res = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    })
    const json = await res.json()
    assert.equal(res.status, 400)
    assert.equal(json.error.code, 'INVALID_JSON')
  })

  await t.test('registro exige los 3 consentimientos y los persiste con versión y fecha', async () => {
    const missingTerms = await call('/api/auth/register', null, {
      name: 'Sin Terminos',
      email: 'no-terms@example.test',
      password: 'Password123',
      termsAccepted: false,
      privacyAccepted: true,
      forumRulesAccepted: true,
    })
    assert.equal(missingTerms.status, 400)
    assert.ok(missingTerms.json.error.details.termsAccepted)

    const missingPrivacy = await call('/api/auth/register', null, {
      name: 'Sin Privacidad',
      email: 'no-privacy@example.test',
      password: 'Password123',
      termsAccepted: true,
      privacyAccepted: false,
      forumRulesAccepted: true,
    })
    assert.equal(missingPrivacy.status, 400)
    assert.ok(missingPrivacy.json.error.details.privacyAccepted)

    const missingForum = await call('/api/auth/register', null, {
      name: 'Sin Foro',
      email: 'no-forum@example.test',
      password: 'Password123',
      termsAccepted: true,
      privacyAccepted: true,
      forumRulesAccepted: false,
    })
    assert.equal(missingForum.status, 400)
    assert.ok(missingForum.json.error.details.forumRulesAccepted)

    const okOwner = await call('/api/auth/register', null, {
      name: 'Owner V2',
      email: 'owner-v2@example.test',
      password: 'Password123',
      termsAccepted: true,
      privacyAccepted: true,
      forumRulesAccepted: true,
    })
    assert.equal(okOwner.status, 201)
    owner = okOwner.json.data

    const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: owner.user.id } })
    assert.ok(dbUser.termsAcceptedAt instanceof Date)
    assert.equal(dbUser.termsVersion, 'v2.0-2026')
    assert.ok(dbUser.privacyAcceptedAt instanceof Date)
    assert.equal(dbUser.privacyVersion, 'v2.0-2026')
    assert.ok(dbUser.forumRulesAcceptedAt instanceof Date)
    assert.equal(dbUser.forumRulesVersion, 'c11-v2.0-2026')

    const okOutsider = await call('/api/auth/register', null, {
      name: 'Outsider V2',
      email: 'outsider-v2@example.test',
      password: 'Password123',
      termsAccepted: true,
      privacyAccepted: true,
      forumRulesAccepted: true,
    })
    assert.equal(okOutsider.status, 201)
    outsider = okOutsider.json.data

    mspAdmin = await prisma.user.create({
      data: {
        name: 'Inspector MSP V2',
        email: 'msp-v2@example.test',
        passwordHash: 'not-used',
        role: 'ADMIN_MSP',
        isActive: true,
      },
    })
  })

  await t.test('plant_bath, hoursWorked, lunarPhase, retos y reversión MSP funcionan juntos', async () => {
    const commRes = await call('/api/communities', owner.token, {
      name: 'Comunidad V2',
      responsible: 'Owner V2',
      location: 'Pichincha',
      province: 'Pichincha',
      description: 'Prueba V2',
      type: 'barrial',
    })
    assert.equal(commRes.status, 201)
    community = commRes.json.data.community

    const gardenRes = await call('/api/gardens', owner.token, {
      name: 'Huerto V2 Medicinal',
      kind: 'ground',
      areaM2: 30,
      province: 'Pichincha',
      provinceCode: '17',
      canton: 'Quito',
      coordinates: { latitude: -0.220189, longitude: -78.512345 },
      characteristics: JSON.stringify({ fences: ['living'], groundDesigns: ['beds'], waterSources: [], irrigationMethods: [], naturalFertilizers: [] }),
      communityId: community.id,
    })
    assert.equal(gardenRes.status, 201)
    garden = gardenRes.json.data.garden

    species = await prisma.medicinalCatalog.create({
      data: { id: 'romero-v2-test', name: 'Romero', latinName: 'Salvia rosmarinus', icon: '🌿' },
    })
    plant = await prisma.cultivatedPlant.create({
      data: {
        realGardenId: garden.id,
        speciesId: species.id,
        plotIndex: 0,
        customName: 'Romero V2',
        registeredById: owner.user.id,
        reviewStatus: 'APPROVED',
      },
    })

    // Validar rango inválido de hoursWorked
    const badHours = await call(`/api/gardens/${garden.id}/activities`, owner.token, {
      type: 'plant_bath',
      performedDate: '2026-11-10',
      targetKind: 'plant',
      plantId: plant.id,
      hoursWorked: 25,
    })
    assert.equal(badHours.status, 400)

    const zeroHours = await call(`/api/gardens/${garden.id}/activities`, owner.token, {
      type: 'plant_bath',
      performedDate: '2026-11-10',
      targetKind: 'plant',
      plantId: plant.id,
      hoursWorked: 0,
    })
    assert.equal(zeroHours.status, 400)

    // Registrar baño de las plantas válido con 1.5 h
    const bathRes = await call(`/api/gardens/${garden.id}/activities`, owner.token, {
      type: 'plant_bath',
      performedDate: '2026-11-10',
      targetKind: 'plant',
      plantId: plant.id,
      hoursWorked: 1.5,
      notes: 'Baño suave con infusión de manzanilla',
      details: { bathPreparation: 'infusion-manzanilla' },
    })
    assert.equal(bathRes.status, 201)
    const activity = bathRes.json.data.activity
    assert.equal(activity.type, 'plant_bath')
    assert.equal(activity.reviewStatus, 'APPROVED')
    assert.equal(activity.reviewedAt, null)
    assert.equal(activity.hoursWorked, 1.5)
    assert.ok(activity.lunarPhase)
    assert.equal(bathRes.json.data.reward.pointsAwarded, 8)

    // El resumen de recompensas incluye horas, total completadas y retos
    const rewardsBefore = await call('/api/users/me/rewards', owner.token, undefined, 'GET')
    assert.equal(rewardsBefore.status, 200)
    assert.equal(rewardsBefore.json.data.stats.totalHoursWorked, 1.5)
    assert.equal(rewardsBefore.json.data.stats.completedActivitiesTotal, 1)
    assert.equal(rewardsBefore.json.data.stats.completedByType.plant_bath, 1)
    const bathChallenge = rewardsBefore.json.data.challenges.find(c => c.code === 'challenge-bath')
    assert.ok(bathChallenge)
    assert.equal(bathChallenge.currentValue, 1)

    // La recomendación lunar de menguante incluye plant_bath
    const waning = calculateDayLunarInfo('2024-02-02', 'America/Guayaquil')
    assert.ok(waning.recommendations.some(r => r.activityType === 'plant_bath' && r.advisory === true))

    // MSP invalida el baño de plantas -> revierte los +8 puntos y descuenta métricas
    const rejected = await reviewActivity(activity.id, 'REJECTED', mspAdmin.id, 'Evidencia insuficiente en prueba V2')
    assert.equal(rejected.pointsReverted, -8)
    const rewardsAfter = await call('/api/users/me/rewards', owner.token, undefined, 'GET')
    assert.equal(rewardsAfter.json.data.points, 0)
    assert.equal(rewardsAfter.json.data.stats.totalHoursWorked, 0)
    assert.equal(rewardsAfter.json.data.stats.completedActivitiesTotal, 0)
  })

  await t.test('bodega valida 5 categorías, errores claros y 404 entre comunidades', async () => {
    for (const category of ['TOOL', 'IMPLEMENT', 'SEED', 'FERTILIZER', 'SUPPLY']) {
      const res = await call(`/api/communities/${community.id}/resources`, owner.token, {
        name: `Recurso ${category}`,
        category,
        quantity: 2,
        unit: 'unidades',
      })
      assert.equal(res.status, 201)
      assert.equal(res.json.data.resource.category, category)
    }

    const badCat = await call(`/api/communities/${community.id}/resources`, owner.token, {
      name: 'Inválido',
      category: 'INVALIDA',
      quantity: 1,
    })
    assert.equal(badCat.status, 400)
    assert.ok(badCat.json.error.details.category)

    const badQty = await call(`/api/communities/${community.id}/resources`, owner.token, {
      name: 'Cantidad cero',
      category: 'TOOL',
      quantity: 0,
    })
    assert.equal(badQty.status, 400)
    assert.ok(badQty.json.error.details.quantity)

    const notFound = await call(`/api/communities/${community.id}/resources/inexistente-v2`, owner.token, { status: 'AGOTADO' }, 'PATCH')
    assert.equal(notFound.status, 404)

    // Un PARTICIPANTE puede ver la bodega pero no crear/editar/borrar recursos, comunidad ni terreno
    await prisma.communityMember.create({
      data: { communityId: community.id, userId: outsider.user.id, roleInCommunity: 'PARTICIPANTE', status: 'ACCEPTED' },
    })
    const listPart = await call(`/api/communities/${community.id}/resources`, outsider.token, undefined, 'GET')
    assert.equal(listPart.status, 200)
    const createPart = await call(`/api/communities/${community.id}/resources`, outsider.token, { name: 'Pala no permitida', category: 'TOOL', quantity: 1 })
    assert.equal(createPart.status, 403)
    const editCommPart = await call(`/api/communities/${community.id}`, outsider.token, { name: 'Hack' }, 'PUT')
    assert.equal(editCommPart.status, 403)
    const editGardenPart = await call(`/api/gardens/${garden.id}`, outsider.token, { name: 'Hack' }, 'PUT')
    assert.equal(editGardenPart.status, 403)
    await prisma.communityMember.delete({
      where: { communityId_userId: { communityId: community.id, userId: outsider.user.id } },
    })
  })

  await t.test('GET /api/gardens-map expone ubicación aproximada y sin datos personales', async () => {
    const res = await call('/api/gardens-map?province=Pichincha', null, undefined, 'GET')
    assert.equal(res.status, 200)
    assert.equal(res.json.data.total, 1)
    const item = res.json.data.gardens[0]
    assert.equal(item.name, 'Huerto V2 Medicinal')
    assert.equal(item.latitude, -0.22)
    assert.equal(item.longitude, -78.512)
    assert.deepEqual(item.fences, ['living'])
    assert.equal(item.plantsCount, 1)
    assert.deepEqual(item.speciesNames, ['Romero'])
    assert.equal(item.email, undefined)
    assert.equal(item.createdById, undefined)
  })

  await t.test('privacidad en GET /api/communities/:id oculta coordenadas y correos a no miembros', async () => {
    const nonMember = await call(`/api/communities/${community.id}`, outsider.token, undefined, 'GET')
    assert.equal(nonMember.status, 200)
    assert.equal(nonMember.json.data.community.gardens[0].latitude, null)
    assert.equal(nonMember.json.data.community.gardens[0].longitude, null)
    assert.equal(nonMember.json.data.community.members[0].user.email, undefined)

    const memberView = await call(`/api/communities/${community.id}`, owner.token, undefined, 'GET')
    assert.equal(memberView.status, 200)
    assert.equal(memberView.json.data.community.gardens[0].latitude, -0.220189)
    assert.equal(memberView.json.data.community.members[0].user.email, 'owner-v2@example.test')
  })

  await t.test('subida de archivo falso en actividad se rechaza por magic bytes y limpia disco', async () => {
    const activityDir = path.join(database.uploads, 'activities')
    const beforeFiles = fs.existsSync(activityDir) ? fs.readdirSync(activityDir) : []

    const fd = new FormData()
    fd.append('type', 'plant_bath')
    fd.append('performedDate', '2026-11-11')
    fd.append('targetKind', 'plant')
    fd.append('plantId', plant.id)
    fd.append('photo', new Blob([Buffer.from('fake image payload')], { type: 'image/png' }), 'spoof.png')

    const rejected = await call(`/api/gardens/${garden.id}/activities`, owner.token, fd)
    assert.equal(rejected.status, 400)
    assert.equal(rejected.json.error.code, 'INVALID_FILE_TYPE')

    const afterFiles = fs.existsSync(activityDir) ? fs.readdirSync(activityDir) : []
    assert.deepEqual(afterFiles, beforeFiles)

    // Subida real válida incluye cabecera nosniff al servirse
    const validFd = new FormData()
    validFd.append('type', 'plant_bath')
    validFd.append('performedDate', '2026-11-11')
    validFd.append('targetKind', 'plant')
    validFd.append('plantId', plant.id)
    validFd.append('photo', new Blob([png], { type: 'image/png' }), 'real.png')
    const accepted = await call(`/api/gardens/${garden.id}/activities`, owner.token, validFd)
    assert.equal(accepted.status, 201)
    const imgUrl = accepted.json.data.activity.evidences[0].fileUrl
    const served = await fetch(base + imgUrl)
    assert.equal(served.status, 200)
    assert.equal(served.headers.get('x-content-type-options'), 'nosniff')
  })

  await t.test('rate limiter devuelve 429 RATE_LIMITED y Retry-After al superar el umbral', async () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 })
    const statuses = []
    let retryAfter = null
    for (let i = 0; i < 3; i++) {
      const req = { ip: '127.0.0.99', baseUrl: '/api/auth', path: '/login' }
      const res = {
        setHeader(k, v) { if (k === 'Retry-After') retryAfter = v },
        status(code) { this._code = code; return this },
        json() { statuses.push(this._code) },
      }
      limiter(req, res, () => statuses.push(200))
    }
    assert.deepEqual(statuses, [200, 200, 429])
    assert.ok(retryAfter)
  })
})
