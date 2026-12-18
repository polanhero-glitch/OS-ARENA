import { expect, test } from '@playwright/test'
import { creds, login } from './helpers'

// Política online-first: sem rede o app avisa e bloqueia gravações; não há fila offline.
const BANNER = 'Sem conexão — alterações não serão salvas.'

test('login sem conexão avisa e não tenta entrar', async ({ page, context }) => {
  await page.goto('/login')
  await context.setOffline(true)
  await expect(page.getByText('Sem conexão — o app precisa de internet para entrar e salvar.')).toBeVisible()
  await page.getByLabel('E-mail').fill(creds('ALFA').email)
  await page.getByLabel('Senha', { exact: true }).fill(creds('ALFA').password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toHaveText('Sem conexão com a internet. Conecte-se e tente novamente.')
  await context.setOffline(false)
  await expect(page.getByText('Sem conexão — o app precisa de internet para entrar e salvar.')).toHaveCount(0)
})

test('sem conexão os botões de gravação ficam bloqueados e voltam com a rede', async ({ page, context }) => {
  await login(page, 'GESTOR')
  await page.goto('/os/nova')
  const submit = page.getByRole('button', { name: 'Abrir OS' })
  await expect(submit).toBeEnabled()
  await context.setOffline(true)
  await expect(page.getByText(BANNER)).toBeVisible()
  await expect(submit).toBeDisabled()
  await context.setOffline(false)
  await expect(page.getByText(BANNER)).toHaveCount(0)
  await expect(submit).toBeEnabled()
})

test('falha de rede na API mostra erro com nova tentativa', async ({ page }) => {
  await login(page, 'GESTOR')
  await page.goto('/os')
  await expect(page.getByRole('heading', { name: 'Ordens de serviço', level: 1 })).toBeVisible()
  // Sessão e perfil já carregados; a próxima consulta à API falha por rede.
  await page.route('**/rest/v1/**', (route) => route.abort('internetdisconnected'))
  await page.locator('nav.sidebar').getByRole('link', { name: 'Início' }).click()
  await expect(page.getByRole('alert').getByText('Não foi possível carregar')).toBeVisible()
  await page.unroute('**/rest/v1/**')
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.getByRole('alert').getByText('Não foi possível carregar')).toHaveCount(0)
})
