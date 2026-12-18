import { expect, test } from '@playwright/test'
import { login } from './helpers'

// Depois de uma versão nova (ou do SW atualizado em outra aba), uma aba antiga pode pedir o arquivo
// de uma tela que não existe mais. O app recarrega uma vez para pegar o build atual; se continuar
// falhando, mostra uma mensagem clara em vez da tela de erro padrão do roteador.
// Sem SW aqui para que as requisições dos arquivos das telas passem pelo page.route.
test.use({ serviceWorkers: 'block' })

const CHUNK = '**/assets/WorkOrdersListPage-*.js'
const HEADING = { name: 'Ordens de serviço', level: 1 } as const

test('arquivo de tela indisponível: recarrega uma vez e abre a tela', async ({ page }) => {
  await login(page, 'GESTOR')
  let aborted = 0
  await page.route(CHUNK, async (route) => {
    if (aborted === 0) {
      aborted++
      await route.abort('failed')
    } else {
      await route.continue()
    }
  })
  await Promise.all([
    page.waitForEvent('load'),
    page.locator('nav.sidebar').getByRole('link', { name: 'Ordens de serviço' }).click(),
  ])
  await expect(page).toHaveURL(/\/os$/)
  await expect(page.getByRole('heading', HEADING)).toBeVisible()
  expect(aborted).toBe(1)
  expect(await page.evaluate(() => sessionStorage.getItem('os-arena:chunk-reload'))).toBeNull()
})

test('arquivo de tela continua indisponível: mensagem clara com Recarregar', async ({ page }) => {
  await login(page, 'GESTOR')
  await page.route(CHUNK, (route) => route.abort('failed'))
  await page.locator('nav.sidebar').getByRole('link', { name: 'Ordens de serviço' }).click()
  await expect(page.getByRole('alert').getByText('Não foi possível abrir esta tela')).toBeVisible()
  await expect(page.getByText('Unexpected Application Error')).toHaveCount(0)
  // Rede/arquivo de volta: Recarregar abre a tela normalmente.
  await page.unroute(CHUNK)
  await page.getByRole('button', { name: 'Recarregar' }).click()
  await expect(page.getByRole('heading', HEADING)).toBeVisible()
})
