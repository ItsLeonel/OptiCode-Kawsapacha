import { test, expect } from '@playwright/test'

for (const [hash, role] of [['admin-msp', 'ADMIN_MSP'], ['admin-tecnico', 'ADMIN_TECNICO']] as const) {
  for (const width of [390, 768, 1440]) {
    test(`Cerrar sesión en ${role} a ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const user = { id: 'qa-admin', name: 'Administración QA', email: 'qa@example.test', role }
      await page.route(new RegExp('^https?://[^/]+/api/'), route => {
        const path = new URL(route.request().url()).pathname
        if (path === '/api/auth/me' || path === '/api/auth/login') {
          return route.fulfill({ status: 200, json: { ok: true, data: { token: 'qa-token', user } } })
        }
        return route.fulfill({ status: 503, json: { ok: false } })
      })
      await page.goto('/#' + hash)
      await page.getByLabel('Correo electrónico').fill(user.email)
      await page.getByLabel('Contraseña').fill('PruebaLocal123!')
      await page.getByRole('button', { name: 'Iniciar sesión' }).click()
      const logout = page.getByRole('button', { name: 'Cerrar sesión de administración' })
      await expect(logout).toBeVisible()
      await expect(logout).toBeInViewport()
      await logout.click()
      await expect(page).toHaveURL(/#bienvenida$/)
      await expect.poll(() => page.evaluate(() => localStorage.getItem('kawsapacha_token'))).toBeNull()
      await page.goto('/#' + hash)
      await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
    })
  }
}
