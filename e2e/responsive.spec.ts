import { expect, test, type Page } from '@playwright/test'
import { expectNoHorizontalOverflow, login } from './helpers'

const WIDTHS = [360, 375, 390, 768, 1280]
const DESKTOP = 1024 // breakpoint do layout com barra lateral (app.css)

async function checkNav(page: Page, width: number) {
  const bottom = page.locator('nav.bottom-nav')
  const side = page.locator('nav.sidebar')
  if (width >= DESKTOP) {
    await expect(side).toBeVisible()
    await expect(bottom).toBeHidden()
  } else {
    await expect(bottom).toBeVisible()
    await expect(side).toBeHidden()
  }
}

test('login sem rolagem horizontal em todas as larguras', async ({ page }) => {
  await page.goto('/login')
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 })
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
    await expectNoHorizontalOverflow(page)
  }
})

test('telas internas se adaptam do celular ao desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await login(page, 'GESTOR')
  // Uma OS com textos longos para testar quebra de linha nos cartões e no detalhe.
  await page.goto('/os/nova')
  await page.getByLabel('Título').fill('Responsivo: troca de reator da luminária do corredor principal')
  await page.getByLabel('Descrição do problema').fill('Luminária piscando no fim do corredor; testar quebra de linha em telas estreitas sem rolagem lateral.')
  await page.getByLabel('Setor responsável').selectOption({ label: 'Setor Gama' })
  await page.getByLabel('Categoria').selectOption({ label: 'Elétrica' })
  await page.getByRole('combobox', { name: /^Local/ }).selectOption({ label: 'Bloco 1 — Térreo' })
  await page.getByRole('button', { name: 'Abrir OS' }).click()
  await expect(page).toHaveURL(/\/os\/(?!nova$)[^/]+$/)
  const detailUrl = page.url()

  const pages: Array<[string, () => Promise<void>]> = [
    ['/', () => expect(page.getByRole('heading', { level: 1 })).toContainText('Olá')],
    ['/os', () => expect(page.getByRole('heading', { name: 'Ordens de serviço', level: 1 })).toBeVisible()],
    [detailUrl, () => expect(page.getByRole('button', { name: 'Cancelar OS' })).toBeVisible()],
  ]
  for (const [url, ready] of pages) {
    await page.goto(url)
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 })
      await ready()
      await checkNav(page, width)
      await expectNoHorizontalOverflow(page)
    }
  }
})
