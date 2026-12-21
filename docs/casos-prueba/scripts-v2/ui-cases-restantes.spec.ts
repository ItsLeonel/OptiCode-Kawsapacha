// Re-ejecución V2 de P-002–P-009 y P-014–P-017 sobre frontend + backend reales (base temporal).
// Se ejecuta igual que ui-cases.spec.ts: copiado dentro de frontend/ y con la API en 127.0.0.1:3000 sobre una base temporal.
// Las adaptaciones a cambios intencionales de la V2 están anotadas en cada caso.
import { test, expect, type Page, type Browser } from '@playwright/test'
import { navigateModule, openGardenSection, nextCommunityStep } from '../tests/community-helpers'
import { expectReady, canvasSlot } from '../tests/garden-helpers'
import catalogue from '../src/features/real-gardens/data/dpa-2026.json' with { type: 'json' }

const EVID = process.env.QA_EVID ?? 'qa-evidencias'
const API = 'http://127.0.0.1:3000/api'
const PHOTO = 'src/features/real-gardens/assets/en-tierra-v1.jpg'
const PASS = 'Prueba2026'
const stamp = Date.now()
const shot = (page: Page, name: string) => page.screenshot({ path: `${EVID}/${name}.png` })

test.use({ viewport: { width: 1440, height: 1000 } })
test.setTimeout(150_000)
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('https://tile.openstreetmap.org/**', route => route.abort())
})

async function apiRegister(name: string, email: string) {
  const r = await fetch(API + '/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password: PASS, termsAccepted: true, privacyAccepted: true, forumRulesAccepted: true }) })
  expect(r.status).toBe(201)
  return (await r.json() as any).data.token as string
}
async function apiToken(email: string) {
  const r = await fetch(API + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PASS }) })
  return (await r.json() as any).data.token as string
}
async function apiGet(token: string, path: string) {
  return await (await fetch(API + path, { headers: { Authorization: `Bearer ${token}` } })).json() as any
}
async function rewardPoints(token: string) {
  const d = (await apiGet(token, '/users/me/rewards')).data
  return (d?.totalPoints ?? d?.points ?? d?.balance) as number
}
async function login(page: Page, email: string) {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Iniciar sesión' }).click()
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(PASS)
  await page.locator('form[aria-label="Iniciar sesión"]').getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible({ timeout: 20_000 })
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(2500)
}
async function newAccount(page: Page, tag: string) {
  const email = `qa.${tag}.${stamp}@example.com`
  await apiRegister('Tester QA', email)
  await login(page, email)
  return email
}
async function pickOption(page: Page, combo: string, text: string, code: string) {
  for (let i = 0; i < 4; i++) {
    await page.getByRole('combobox', { name: combo }).fill(text)
    try { await page.getByRole('option', { name: new RegExp(`${code}$`) }).click({ timeout: 5_000 }); return } catch { await page.waitForTimeout(500) }
  }
  throw new Error(`No se pudo elegir ${combo} ${text}`)
}
async function chooseTerritory(page: Page, province: string) {
  await page.getByLabel('Provincia de la comunidad').selectOption(province)
  const prov = catalogue.provinces.find(p => p.name.toLowerCase() === province.toLowerCase())!
  const canton = catalogue.cantons.find(c => c.provinceCode === prov.code)!
  const parish = catalogue.parishes.find(p => p.cantonCode === canton.code)!
  await pickOption(page, 'Cantón', canton.name, canton.code)
  await pickOption(page, 'Parroquia', parish.name, parish.code)
}
async function quickCommunity(page: Page, name: string, province = 'Pichincha') {
  await navigateModule(page, 'Comunidad')
  await page.getByRole('button', { name: 'Crear mi comunidad', exact: true }).click()
  await nextCommunityStep(page)
  await chooseTerritory(page, province)
  await nextCommunityStep(page)
  await page.getByRole('button', { name: 'Editar identidad', exact: true }).click()
  await page.getByLabel('Nombre de la comunidad').fill(name)
  await page.getByRole('button', { name: 'Editar responsable', exact: true }).click()
  await page.getByLabel('Persona responsable').fill('Tester QA')
  await nextCommunityStep(page)
  await page.getByRole('button', { name: 'Crear comunidad', exact: true }).click()
  await expect(page.locator('.community-wizard')).toHaveCount(0, { timeout: 20_000 })
}
async function registerGarden(page: Page, name: string, area: string) {
  await navigateModule(page, 'Mi Huerto')
  await page.getByRole('button', { name: 'Registrar mi terreno', exact: true }).click()
  await page.locator('.rg-type-option:has(input[value="ground"])').click()
  await page.locator('#rg-irrigationAvailability label:has(input[value="unknown"])').click()
  await page.locator('#rg-soilType-heading').click()
  await page.locator('#rg-soilType label:has(input[value="loam"])').click()
  await page.locator('#rg-naturalFertilizers-heading').click()
  await page.getByRole('button', { name: 'Guardar mi terreno', exact: true }).click()
  const confirm = page.getByRole('dialog', { name: 'Confirma el registro de tu terreno' })
  await confirm.getByLabel('Nombre del huerto').fill(name)
  await confirm.getByLabel('Superficie aproximada').fill(area)
  await confirm.getByRole('button', { name: 'Guardar mi terreno', exact: true }).click()
  await expect(confirm).toHaveCount(0, { timeout: 20_000 })
}
async function openTerrain(page: Page) {
  await navigateModule(page, 'Mi Huerto')
  await page.getByRole('button', { name: 'Ver características de mi terreno' }).click()
}
async function plantInSlot(page: Page, species: string, slot = 1) {
  const views = page.getByRole('navigation', { name: 'Vistas de Mi Jardín' })
  if (await views.count()) await views.getByRole('button', { name: 'Mi Jardín', exact: true }).click()
  await expectReady(page)
  await canvasSlot(page, slot)
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Galería', exact: true }).click()
  await (await chooser).setFiles(PHOTO)
  await page.getByLabel('Especie medicinal').selectOption(species)
  await page.getByRole('button', { name: 'Añadir a mi huerto', exact: true }).click()
  await expect(page.getByText('1 planta registrada')).toBeVisible({ timeout: 20_000 })
}
async function recordWatering(page: Page, plantLabel: string) {
  await page.getByRole('navigation', { name: 'Acciones de tu jardín' }).getByRole('button', { name: 'Registrar actividad', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Registrar actividad', exact: true })
  await expect(dialog).toBeVisible()
  await dialog.locator('.activity-garden-card[title="Riego"]').click()
  await dialog.getByRole('button', { name: /Cambiar planta|Elegir ubicación/ }).click()
  await dialog.getByLabel('Ubicación de la actividad', { exact: true }).selectOption({ label: plantLabel })
  await dialog.locator('.activity-garden-field-person input').fill('Tester QA')
  await dialog.locator('.activity-garden-observations textarea').fill('Riego de la re-ejecución V2.')
  await dialog.getByLabel('Cantidad', { exact: false }).fill('2')
  await dialog.getByLabel('Unidad', { exact: true }).selectOption('L')
  await dialog.getByRole('button', { name: 'Registrar actividad', exact: true }).click()
  await expect(dialog).toHaveCount(0, { timeout: 20_000 })
}
const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)

test('P-002 Validación de formularios de registro e inicio de sesión', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Crear cuenta' }).click()
  const form = page.locator('form[aria-label="Crear cuenta"]')
  await form.getByRole('button', { name: 'Crear mi cuenta' }).click()
  for (const msg of ['Escribe tu correo electrónico.', 'Escribe tu contraseña.', 'Confirma tu contraseña.']) await expect(form.getByText(msg)).toBeVisible()
  await page.getByLabel('Nombre completo').fill('A')
  await page.getByLabel('Correo electrónico').fill('correo-invalido')
  await page.getByLabel('Contraseña', { exact: true }).fill('abc')
  await page.getByLabel('Confirmar contraseña').fill('xyz')
  await form.getByRole('button', { name: 'Crear mi cuenta' }).click()
  for (const msg of ['Escribe tu nombre completo (al menos 2 caracteres).', 'Escribe un correo válido, por ejemplo: nombre@correo.com.', 'Usa al menos 8 caracteres, una letra y un número.', 'Las contraseñas deben coincidir.']) await expect(form.getByText(msg)).toBeVisible()
  await shot(page, 'P-002-1-validaciones-registro')
  // V2: con datos válidos pero sin consentimientos, la cuenta no se crea.
  await page.getByLabel('Nombre completo').fill('Usuario Prueba')
  await page.getByLabel('Correo electrónico').fill(`qa.p002.${stamp}@example.com`)
  await page.getByLabel('Contraseña', { exact: true }).fill(PASS)
  await page.getByLabel('Confirmar contraseña').fill(PASS)
  await form.getByRole('button', { name: 'Crear mi cuenta' }).click()
  await expect(form.locator('.auth-consents [role="alert"]')).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Iniciar sesión' }).click()
  const loginForm = page.locator('form[aria-label="Iniciar sesión"]')
  await loginForm.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(loginForm.getByText('Escribe tu correo electrónico.')).toBeVisible()
  await expect(loginForm.getByText('Escribe tu contraseña.')).toBeVisible()
  // V2: con servicio de autenticación real, una contraseña incorrecta se rechaza sin abrir sesión.
  await page.getByLabel('Correo electrónico').fill(`qa.p002.${stamp}@example.com`)
  await page.getByLabel('Contraseña', { exact: true }).fill('Incorrecta2026')
  await loginForm.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(loginForm.getByText('Correo o contraseña incorrectos.')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toHaveCount(0)
  await shot(page, 'P-002-2-login-sin-sesion')
})

test('P-003 Crear comunidad: validaciones y creación correcta', async ({ page }) => {
  await newAccount(page, 'p003')
  await navigateModule(page, 'Comunidad')
  await page.getByRole('button', { name: 'Crear mi comunidad', exact: true }).click()
  await page.getByRole('button', { name: /^Familiar/ }).click()
  await nextCommunityStep(page)
  await nextCommunityStep(page)
  await expect(page.getByRole('alert')).toContainText('24 provincias')
  await chooseTerritory(page, 'Pichincha')
  await nextCommunityStep(page)
  await page.getByRole('button', { name: 'Editar identidad', exact: true }).click()
  await page.getByLabel('Nombre de la comunidad').fill('AB')
  await nextCommunityStep(page)
  await expect(page.getByRole('alert')).toContainText('entre 3 y 80')
  await page.getByLabel('Nombre de la comunidad').fill('Huerto Prueba QA')
  await page.getByRole('button', { name: 'Editar responsable', exact: true }).click()
  await page.getByLabel('Persona responsable').fill('A')
  await nextCommunityStep(page)
  await expect(page.getByRole('alert')).toContainText(/responsable/i)
  await page.getByLabel('Persona responsable').fill('Tester QA')
  await page.getByLabel('Teléfono').fill('123')
  await nextCommunityStep(page)
  await expect(page.getByRole('alert')).toContainText('teléfono válido')
  await page.getByLabel('Teléfono').fill('+593 99 000 0000')
  await page.getByLabel('Correo electrónico').fill('x@')
  await nextCommunityStep(page)
  await expect(page.getByRole('alert')).toContainText('correo electrónico válido')
  await page.getByLabel('Correo electrónico').fill('qa@example.com')
  await nextCommunityStep(page)
  await page.getByRole('button', { name: 'Crear comunidad', exact: true }).click()
  await expect(page.locator('.community-wizard')).toHaveCount(0, { timeout: 20_000 })
  await expect(page.locator('main')).toContainText('Huerto Prueba QA')
  await shot(page, 'P-003-1-comunidad-creada')
})

test('P-004 Editar comunidad y conservación tras recarga', async ({ page }) => {
  await newAccount(page, 'p004')
  await quickCommunity(page, 'Huerto Prueba QA')
  await page.getByRole('button', { name: /Editar comunidad|Editar información/ }).first().click()
  await nextCommunityStep(page)
  await nextCommunityStep(page)
  await page.getByRole('button', { name: 'Editar identidad', exact: true }).click()
  await page.getByLabel('Nombre de la comunidad').fill('Huerto Prueba QA 2')
  await page.getByLabel('Acerca de la comunidad').fill('x'.repeat(600))
  const length = await page.getByLabel('Acerca de la comunidad').evaluate(el => (el as HTMLTextAreaElement).value.length)
  expect(length).toBeLessThanOrEqual(500)
  await page.getByLabel('Acerca de la comunidad').fill('Comunidad de prueba de la re-ejecución V2.')
  await nextCommunityStep(page)
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click()
  await expect(page.locator('.community-wizard')).toHaveCount(0, { timeout: 20_000 })
  await expect(page.locator('main')).toContainText('Huerto Prueba QA 2')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible({ timeout: 20_000 })
  await navigateModule(page, 'Comunidad')
  await expect(page.locator('main')).toContainText('Huerto Prueba QA 2', { timeout: 20_000 })
  await shot(page, 'P-004-1-comunidad-editada-tras-recarga')
})

test('P-005 Selección de provincia, cantón y parroquia coherentes', async ({ page }) => {
  await newAccount(page, 'p005')
  await navigateModule(page, 'Comunidad')
  await page.getByRole('button', { name: 'Crear mi comunidad', exact: true }).click()
  await nextCommunityStep(page)
  const canton = page.getByRole('combobox', { name: 'Cantón' })
  const parish = page.getByRole('combobox', { name: 'Parroquia' })
  await page.getByLabel('Provincia de la comunidad').selectOption('Azuay')
  await canton.click()
  const options = page.locator('.rg-select-popover').getByRole('option')
  await expect(options.first()).toBeVisible()
  const azuay = catalogue.cantons.filter(c => c.provinceCode === '01').map(c => c.code).sort()
  expect((await options.allTextContents()).map(t => t.trim().slice(-4)).sort()).toEqual(azuay)
  const cuenca = catalogue.cantons.find(c => c.code === '0101')!
  await pickOption(page, 'Cantón', cuenca.name, cuenca.code)
  const p = catalogue.parishes.find(x => x.cantonCode === '0101')!
  await pickOption(page, 'Parroquia', p.name, p.code)
  await expect(page.getByText('Región: Sierra')).toBeVisible()
  await shot(page, 'P-005-1-azuay-sierra')
  // Alternativa accesible: selector de provincia operado con teclado.
  await page.getByLabel('Provincia de la comunidad').focus()
  await page.getByLabel('Provincia de la comunidad').selectOption('Guayas')
  await expect(canton).toHaveValue('')
  await expect(parish).toHaveValue('')
  await canton.click()
  const guayas = catalogue.cantons.filter(c => c.provinceCode === '09').map(c => c.code).sort()
  expect((await options.allTextContents()).map(t => t.trim().slice(-4)).sort()).toEqual(guayas)
  await page.keyboard.press('Escape')
  await expect(page.getByText('Región: Costa')).toBeVisible()
  await shot(page, 'P-005-2-guayas-costa')
})

test('P-006 y P-007 Registrar huerto real, editarlo y cancelar la edición', async ({ page }) => {
  await newAccount(page, 'p006')
  await quickCommunity(page, 'Comunidad Sierra QA')
  await registerGarden(page, 'Huerto QA Sierra', '25')
  await openTerrain(page)
  for (const t of ['Tu huerto real', 'En tierra · 25 m²', 'Franco']) await expect(page.locator(`text=${t} >> visible=true`).first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Huerto QA Sierra').filter({ visible: true }).first()).toBeVisible()
  await shot(page, 'P-006-1-huerto-registrado')
  // P-007
  await page.locator('button', { hasText: 'Editar terreno' }).click()
  await expect(page.getByRole('heading', { name: 'Huerto QA Sierra' })).toBeVisible({ timeout: 20_000 })
  await shot(page, 'P-006-2-mi-terreno')
  await page.getByRole('button', { name: 'Editar mi huerto' }).click()
  await page.waitForTimeout(1000)
  await shot(page, 'P-007-0-formulario')
  await page.getByLabel('Nombre del huerto').fill('Huerto Cancelado')
  await page.getByRole('button', { name: /Cancelar/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Huerto QA Sierra' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Huerto Cancelado')).toHaveCount(0)
  await page.getByRole('button', { name: 'Editar mi huerto' }).click()
  await page.getByLabel(/Superficie/).first().fill('40')
  await page.getByRole('button', { name: /Guardar/ }).first().click()
  await expect(page.getByText('40 m²').filter({ visible: true }).first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('heading', { name: 'Huerto QA Sierra' })).toBeVisible()
  await shot(page, 'P-007-1-huerto-editado')
})

test('P-008 Persistencia al recargar y desde otro origen', async ({ page, browser }) => {
  const email = await newAccount(page, 'p008')
  await quickCommunity(page, 'Comunidad Persistente QA')
  await registerGarden(page, 'Huerto Persistente', '15')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Cerrar sesión' }).or(page.getByRole('button', { name: 'Abrir menú de navegación' })).first()).toBeAttached({ timeout: 20_000 })
  await navigateModule(page, 'Mi Huerto')
  await expect(page.getByText('Huerto Persistente').filter({ visible: true }).first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(/15 m²/).filter({ visible: true }).first()).toBeVisible()
  // V2: con sesión los datos viven en el servidor; otro origen (localhost) los recupera tras iniciar sesión.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, baseURL: 'http://localhost:5173' })
  const other = await ctx.newPage()
  await other.route('https://tile.openstreetmap.org/**', r => r.abort())
  await login(other, email)
  await navigateModule(other, 'Mi Huerto')
  await expect(other.getByText('Huerto Persistente').filter({ visible: true }).first()).toBeVisible({ timeout: 20_000 })
  await shot(other, 'P-008-1-huerto-otro-origen')
  await ctx.close()
})

test('P-009 Uso con teclado y pantalla móvil básica', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Crear cuenta' }).click()
  await page.getByLabel('Nombre completo').focus()
  await page.keyboard.type('Teclado QA')
  await page.keyboard.press('Tab')
  await page.keyboard.type(`qa.p009.${stamp}@example.com`)
  await page.keyboard.press('Tab')
  await page.keyboard.type(PASS)
  await page.keyboard.press('Tab') // botón mostrar contraseña
  await page.keyboard.press('Tab')
  await page.keyboard.type(PASS)
  for (const name of ['termsAccepted', 'privacyAccepted', 'forumRulesAccepted']) {
    await page.locator(`input[name="${name}"]`).focus()
    await page.keyboard.press('Space')
  }
  await page.locator('form[aria-label="Crear cuenta"]').getByRole('button', { name: 'Crear mi cuenta' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible({ timeout: 20_000 })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.waitForTimeout(2500)
  expect(await noHorizontalScroll(page)).toBe(true)
  await navigateModule(page, 'Comunidad')
  await page.waitForTimeout(800)
  expect(await noHorizontalScroll(page)).toBe(true)
  await shot(page, 'P-009-1-comunidad-375px')
  await navigateModule(page, 'Mi Huerto')
  await page.waitForTimeout(800)
  expect(await noHorizontalScroll(page)).toBe(true)
  await page.goto('/')
  await page.waitForTimeout(1500)
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('P-014, P-015 y P-016 Catálogo, planta, Pasaporte, actividad, puntos y reingreso', async ({ page, browser }) => {
  const email = await newAccount(page, 'p014')
  await quickCommunity(page, 'Comunidad Jardín QA')
  await registerGarden(page, 'Huerto Jardín QA', '20')
  await openGardenSection(page, 'Catálogo medicinal')
  await page.getByLabel('Buscar plantas').fill('zzz')
  await expect(page.getByText('No hay especies que coincidan')).toBeVisible()
  await page.getByLabel('Buscar plantas').fill('Manzanilla')
  await expect(page.locator('.mc-card h3', { hasText: 'Manzanilla' })).toBeVisible()
  await shot(page, 'P-014-1-catalogo-busqueda')
  await navigateModule(page, 'Mi Huerto')
  const token = await apiToken(email)
  expect(await rewardPoints(token)).toBe(0)
  await plantInSlot(page, 'Manzanilla', 1)
  await canvasSlot(page, 1)
  const passport = page.getByRole('dialog', { name: 'Manzanilla', exact: true })
  await expect(passport).toContainText('Parcela 2', { timeout: 20_000 })
  await shot(page, 'P-014-2-pasaporte')
  await page.getByRole('button', { name: 'Cerrar Pasaporte Vivo' }).click()
  const afterSowing = await rewardPoints(token)
  await recordWatering(page, 'Manzanilla · Espacio 2')
  const afterWatering = await rewardPoints(token)
  // P-016: un segundo riego de la misma planta y fecha queda bloqueado en el formulario.
  await page.getByRole('navigation', { name: 'Acciones de tu jardín' }).getByRole('button', { name: 'Registrar actividad', exact: true }).click()
  const dup = page.getByRole('dialog', { name: 'Registrar actividad', exact: true })
  await dup.locator('.activity-garden-card[title="Riego"]').click()
  await dup.getByRole('button', { name: /Cambiar planta|Elegir ubicación/ }).click()
  await dup.getByLabel('Ubicación de la actividad', { exact: true }).selectOption({ label: 'Manzanilla · Espacio 2' })
  await expect(dup.getByRole('button', { name: 'Registrar actividad', exact: true })).toBeDisabled()
  await dup.getByRole('button', { name: 'Cerrar registro' }).click()
  await openGardenSection(page, 'Bitácora')
  await expect(page.locator('main')).toContainText('Riego', { timeout: 20_000 })
  await shot(page, 'P-014-3-bitacora-riego')
  // P-016: anular el riego deja de sumar sus puntos.
  await page.getByRole('button', { name: /Ver detalle/ }).first().click()
  await page.waitForTimeout(1000)
  let voidMethod = 'interfaz'
  if (await page.locator('#bv-void-reason').count()) {
    await page.locator('#bv-void-reason').fill('Registro duplicado en la prueba')
    await page.getByRole('button', { name: 'Anular registro' }).click()
  } else {
    voidMethod = 'API (la vista de detalle no ofrece anular registros del servidor)'
    await shot(page, 'P-016-0-detalle-sin-anular')
    const gl = (await apiGet(token, '/gardens')).data
    const gardens = gl?.gardens ?? gl ?? []
    const gid = gardens[0]?.id
    const al = (await apiGet(token, `/gardens/${gid}/activities`)).data
    const acts = al?.activities ?? al ?? []
    const w = acts.find((x: any) => x.type === 'watering')
    const r = await fetch(`${API}/gardens/${gid}/activities/${w.id}/void`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'Registro duplicado en la prueba' }) })
    expect(r.status).toBeLessThan(300)
  }
  test.info().annotations.push({ type: 'anulacion', description: voidMethod })
  await expect.poll(() => rewardPoints(token), { timeout: 15_000 }).toBe(afterSowing)
  test.info().annotations.push({ type: 'puntos', description: `siembra ${afterSowing}, riego ${afterWatering - afterSowing}, tras anular ${await rewardPoints(token)}` })
  expect(afterSowing).toBe(20)
  expect(afterWatering - afterSowing).toBe(5)
  await navigateModule(page, 'Mi Camino Verde')
  await page.waitForTimeout(1500)
  await shot(page, 'P-016-1-camino-verde')
  // P-015: reingreso en un navegador limpio conserva planta y actividad.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, baseURL: 'http://127.0.0.1:5173' })
  const p2 = await ctx.newPage()
  await p2.route('https://tile.openstreetmap.org/**', r => r.abort())
  await login(p2, email)
  await navigateModule(p2, 'Mi Huerto')
  await expectReady(p2)
  await canvasSlot(p2, 1)
  await expect(p2.getByRole('dialog', { name: 'Manzanilla', exact: true })).toContainText('Parcela 2', { timeout: 20_000 })
  await p2.getByRole('button', { name: 'Cerrar Pasaporte Vivo' }).click()
  await openGardenSection(p2, 'Bitácora')
  await expect(p2.locator('main')).toContainText('Riego', { timeout: 20_000 })
  await shot(p2, 'P-015-1-reingreso')
  await ctx.close()
})

test('P-017 Catálogo de plantas medicinales: búsqueda y ficha de especie', async ({ page }) => {
  await newAccount(page, 'p017')
  await openGardenSection(page, 'Catálogo medicinal')
  const cards = page.locator('.mc-card')
  await expect(cards.first()).toBeVisible({ timeout: 20_000 })
  const total = await cards.count()
  expect(total).toBeGreaterThanOrEqual(20)
  await page.getByLabel('Buscar plantas').fill('mAnZaNiLlA')
  await expect(page.locator('.mc-card h3', { hasText: 'Manzanilla' })).toBeVisible()
  await page.getByLabel('Buscar plantas').fill('zzz')
  await expect(page.getByText('No hay especies que coincidan')).toBeVisible()
  await page.getByLabel('Buscar plantas').fill('Manzanilla')
  await page.locator('.mc-card', { hasText: 'Manzanilla' }).first().getByRole('button', { name: /Ver ficha/ }).click()
  const detail = page.locator('main')
  for (const text of ['Matricaria chamomilla', 'Asteraceae', 'CC BY-SA', 'Saberes y usos tradicionales', 'Precauciones']) await expect(detail).toContainText(text)
  await shot(page, 'P-017-1-ficha-especie')
  test.info().annotations.push({ type: 'especies', description: String(total) })
})
