import { test, expect } from './e2e'

test.setTimeout(60_000)

test('registro muestra 3 consentimientos obligatorios, modal legal y fuentes de información', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Crear cuenta' }).click()
  await page.getByLabel('Nombre completo').fill('Rosa QA V2')
  await page.getByLabel('Correo electrónico').fill('rosa.v2@example.ec')
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave1234')
  await page.getByLabel('Confirmar contraseña').fill('Clave1234')

  // Sin aceptar los 3 consentimientos se muestran mensajes de error completos
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click()
  await expect(page.getByText('Debes aceptar los términos y condiciones de uso para registrarte.')).toBeVisible()
  await expect(page.getByText('Debes aceptar la política de uso de datos personales para registrarte.')).toBeVisible()
  await expect(page.getByText('Debes aceptar las reglas de participación en el foro comunitario.')).toBeVisible()

  // Abrir documento legal y aceptar desde el modal
  await page.getByRole('button', { name: 'Reglas de participación en el foro' }).click()
  const legalDialog = page.getByRole('dialog', { name: 'Reglas de participación en el foro comunitario' })
  await expect(legalDialog).toBeVisible()
  await legalDialog.getByRole('button', { name: 'Aceptar y continuar' }).click()
  await expect(page.locator('input[name="forumRulesAccepted"]')).toBeChecked()

  // Abrir modal de fuentes de información desde la pantalla de acceso
  await page.getByRole('button', { name: /Fuentes de información/i }).click()
  const sourcesDialog = page.getByRole('dialog', { name: /Fuentes de información y referencias/i })
  await expect(sourcesDialog).toBeVisible()
  await expect(sourcesDialog).toContainText('MSP Ecuador (2017)')
  await expect(sourcesDialog).toContainText('ISO/IEC 25010:2023')
  await sourcesDialog.getByRole('button', { name: 'Entendido' }).click()
  await expect(sourcesDialog).toHaveCount(0)
})

test('pantalla de bienvenida mantiene layout sin desbordamiento en 360px, 768px y 1366px', async ({ page }) => {
  for (const width of [360, 768, 1366]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Crear mi cuenta' })).toBeVisible()
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
    expect(noOverflow, `Desbordamiento horizontal en ${width}px`).toBe(true)
  }
})

test('cambio de sesión o cierre en otra pestaña sincroniza identidad y evita mezclar JWT', async ({ context, page }) => {
  await context.route(/^https?:\/\/[^/]+\/api\//, route => {
    const url = route.request().url()
    if (url.includes('/api/catalog')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { species: [] } }) })
    if (url.includes('/api/communities')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { communities: [] } }) })
    if (url.includes('/api/notifications')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { notifications: [], unreadCount: 0 } }) })
    if (url.includes('/api/users/me/invitations')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { invitations: [] } }) })
    if (url.includes('/api/users/me/rewards')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { userId: 'u-a', points: 0, level: 'Semilla', nextLevel: null, remaining: 0, progressPercent: 0, ledger: [], badges: [], missions: [], challenges: [], stats: { completedActivitiesTotal: 0, totalHoursWorked: 0, distinctActivityTypes: 0, completedByType: {} } } }) })
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: {} }) })
  })

  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('kawsapacha_token', 'token-a')
    localStorage.setItem('kawsapacha_user', JSON.stringify({ id: 'u-a', name: 'Usuario A', email: 'a@test.ec', role: 'USUARIO' }))
  })
  await page.goto('/#comunidades')
  await page.reload()
  await expect(page.getByText(/Usuario A · USUARIO/)).toBeVisible()

  // Segunda pestaña del mismo contexto (comparte localStorage) cambia a Usuario B
  const tab2 = await context.newPage()
  await tab2.goto('/')
  await tab2.evaluate(() => {
    localStorage.setItem('kawsapacha_token', 'token-b')
    localStorage.setItem('kawsapacha_user', JSON.stringify({ id: 'u-b', name: 'Usuario B', email: 'b@test.ec', role: 'USUARIO' }))
  })
  // Sin recargar la pestaña 1, debe sincronizar la identidad y redirigir a Inicio (#mi-jardin)
  await expect(page).toHaveURL(/#mi-jardin$/)
  await expect(page.getByText(/La sesión cambió en otra pestaña a Usuario B/)).toBeVisible()
  await page.getByRole('button', { name: 'Comunidad' }).first().click()
  await expect(page.getByText(/Usuario B · USUARIO/)).toBeVisible()

  // Cerrar sesión en la segunda pestaña debe cerrar también la primera sin recargar
  await tab2.evaluate(() => {
    localStorage.removeItem('kawsapacha_token')
    localStorage.removeItem('kawsapacha_user')
  })
  await expect(page.getByRole('button', { name: 'Crear mi cuenta' })).toBeVisible()
  await tab2.close()
})

test('encabezado de Mi terreno en móvil (390px) conserva altura compacta sin estirarse', async ({ page }) => {
  await page.route(/^https?:\/\/[^/]+\/api\//, route => {
    const url = route.request().url()
    if (url.includes('/api/catalog')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { species: [] } }) })
    if (url.includes('/api/communities') && url.endsWith('/members')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { members: [{ id: 'm1', communityId: 'c1', userId: 'u-a', roleInCommunity: 'RESPONSABLE', status: 'ACCEPTED', joinedAt: '2026-12-20T00:00:00Z', user: { id: 'u-a', name: 'Usuario A', email: 'a@test.ec', role: 'USUARIO' } }] } }) })
    }
    if (url.includes('/api/communities')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { communities: [{ id: 'c1', name: 'Test1', responsible: 'Usuario A', location: 'Pichincha', description: '', type: 'familiar', province: 'Pichincha', status: 'APPROVED', creatorId: 'u-a', _count: { members: 1, gardens: 1 } }] } }) })
    }
    if (url.includes('/api/gardens')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { gardens: [{ id: 'g1', name: 'Huerto test1', kind: 'vertical', areaM2: 25, province: 'Pichincha', provinceCode: '17', canton: 'Quito', cantonCode: '1701', parish: 'Amaguaña', parishCode: '170152', reference: '', latitude: null, longitude: null, irrigationAvailability: 'available', soilType: null, characteristics: null, communityId: 'c1', createdById: 'u-a', community: { name: 'Test1', province: 'Pichincha', location: 'Pichincha' } }] } }) })
    }
    if (url.includes('/api/plants')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { plants: [] } }) })
    if (url.includes('/api/activities')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { activities: [] } }) })
    if (url.includes('/api/notifications')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { notifications: [], unreadCount: 0 } }) })
    if (url.includes('/api/users/me/invitations')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { invitations: [] } }) })
    if (url.includes('/api/users/me/rewards')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: { userId: 'u-a', points: 0, level: 'Semilla', nextLevel: null, remaining: 0, progressPercent: 0, ledger: [], badges: [], missions: [], challenges: [], stats: { completedActivitiesTotal: 0, totalHoursWorked: 0, distinctActivityTypes: 0, completedByType: {} } } }) })
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, data: {} }) })
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('kawsapacha_token', 'token-a')
    localStorage.setItem('kawsapacha_user', JSON.stringify({ id: 'u-a', name: 'Usuario A', email: 'a@test.ec', role: 'USUARIO' }))
  })
  await page.goto('/#mi-jardin/terreno')
  await page.reload()
  const sign = page.locator('.garden-welcome-sign')
  await expect(sign).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mi terreno', exact: true })).toBeVisible()
  const box = await sign.boundingBox()
  expect(box, 'Bounding box de .garden-welcome-sign').not.toBeNull()
  expect(box!.height, 'El letrero no debe estirarse verticalmente a 680px en móvil').toBeLessThan(260)
  await expect(page.getByRole('button', { name: 'Mi Jardín' })).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Mi terreno' })).toBeInViewport()
})
