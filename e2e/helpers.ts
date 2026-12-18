import { expect, type Page } from '@playwright/test'

export type Who = 'GESTOR' | 'ALFA' | 'NOVO' | 'BETA'

export const creds = (who: Who) => ({
  email: process.env[`E2E_${who}_EMAIL`]!,
  password: process.env[`E2E_${who}_PASSWORD`]!,
})

/** Entra pela tela de login real e espera a área interna. */
export async function login(page: Page, who: Who, landing: RegExp = /\/$/) {
  const { email, password } = creds(who)
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(landing)
}

/** Largura do documento não pode passar da viewport (sem rolagem horizontal). */
export async function expectNoHorizontalOverflow(page: Page) {
  const { scroll, inner } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }))
  expect(scroll, `scrollWidth ${scroll} > innerWidth ${inner}`).toBeLessThanOrEqual(inner)
}
