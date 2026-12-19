import { expect, test, type Page } from '@playwright/test'
import { login, type Who } from './helpers'

// Achado do PT-07: no celular o funcionário não tinha como sair (o Sair ficava só na barra lateral).
// Cobre gestor e funcionário em tela estreita (barra inferior) e larga (barra lateral).

const NARROW = { width: 390, height: 844 }
const WIDE = { width: 1280, height: 800 }

async function expectSignedOut(page: Page) {
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/os')
  await expect(page).toHaveURL(/\/login$/)
}

/** Caminho do celular: o item da barra inferior que leva à tela com o botão Sair. */
const NARROW_PATH: Record<'GESTOR' | 'ALFA', string> = { GESTOR: 'Mais', ALFA: 'Meu perfil' }

for (const who of ['GESTOR', 'ALFA'] as const satisfies readonly Who[]) {
  const label = who === 'GESTOR' ? 'gestor' : 'funcionário'

  test(`${label} sai em tela estreita`, async ({ page }) => {
    await page.setViewportSize(NARROW)
    await login(page, who)
    await expect(page.locator('nav.sidebar')).toBeHidden()
    await page.locator('nav.bottom-nav').getByRole('link', { name: NARROW_PATH[who] }).click()
    const sair = page.locator('main').getByRole('button', { name: 'Sair' })
    await expect(sair).toBeVisible()
    await sair.click()
    await expectSignedOut(page)
  })

  test(`${label} sai em tela larga`, async ({ page }) => {
    await page.setViewportSize(WIDE)
    await login(page, who)
    // No desktop o Sair fica só na barra lateral; o do perfil (para celular) não aparece.
    await page.goto('/perfil')
    await expect(page.getByRole('heading', { name: 'Meu perfil', level: 1 })).toBeVisible()
    await expect(page.locator('main').getByRole('button', { name: 'Sair' })).toBeHidden()
    const sair = page.locator('nav.sidebar').getByRole('button', { name: 'Sair' })
    await expect(sair).toBeVisible()
    await sair.click()
    await expectSignedOut(page)
  })
}

test('funcionário também sai pelo perfil em largura de tablet', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await login(page, 'ALFA')
  await page.goto('/perfil')
  await page.locator('main').getByRole('button', { name: 'Sair' }).click()
  await expectSignedOut(page)
})
