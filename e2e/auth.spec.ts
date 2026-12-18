import { expect, test } from '@playwright/test'
import { creds, login } from './helpers'

test('rota interna sem sessão leva ao login', async ({ page }) => {
  await page.goto('/os')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
})

test('senha errada mostra erro e não entra', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(creds('ALFA').email)
  await page.getByLabel('Senha', { exact: true }).fill('senha-errada-123')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos.')
  await expect(page).toHaveURL(/\/login$/)
})

test('primeiro acesso obriga a trocar a senha temporária', async ({ page }) => {
  await login(page, 'NOVO', /\/trocar-senha$/)
  await expect(page.getByRole('heading', { name: 'Crie sua senha' })).toBeVisible()
  // Rotas internas continuam bloqueadas até a troca.
  await page.goto('/os')
  await expect(page).toHaveURL(/\/trocar-senha$/)
  const nova = `Nova${Date.now()}senha`
  await page.getByLabel('Nova senha', { exact: true }).fill(nova)
  await page.getByLabel('Confirme a nova senha').fill(nova)
  await page.getByRole('button', { name: 'Salvar nova senha' }).click()
  await expect(page).toHaveURL(/\/$/)
  process.env.E2E_NOVO_PASSWORD = nova
})

test('funcionário não acessa telas de gestor', async ({ page }) => {
  await login(page, 'ALFA')
  for (const path of ['/os/nova', '/setores', '/usuarios']) {
    await page.goto(path)
    await expect(page.getByText('Tela disponível só para gestores')).toBeVisible()
  }
})

test('sair encerra a sessão', async ({ page }) => {
  await login(page, 'BETA')
  await page.getByRole('button', { name: 'Sair' }).first().click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
})
