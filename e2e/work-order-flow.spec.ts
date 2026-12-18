import { expect, test, type Page } from '@playwright/test'
import { login } from './helpers'

// Fluxo completo com papéis e setores reais (RLS no banco local):
// gestor abre → funcionário de outro setor não vê → funcionário do setor executa e conclui → gestor reabre.
test.describe.configure({ mode: 'serial' })

let code = ''
const title = `Lâmpada queimada E2E ${Date.now().toString(36)}`

async function openDetail(page: Page) {
  await page.goto(`/os/${code}`)
  await expect(page.getByRole('article', { name: `Ordem de serviço ${code}` })).toBeVisible()
}

test('gestor abre OS para o Setor Alfa', async ({ page }) => {
  await login(page, 'GESTOR')
  await page.goto('/os/nova')
  await page.getByLabel('Título').fill(title)
  await page.getByLabel('Descrição do problema').fill('Lâmpada do corredor não acende desde ontem. Dados fictícios.')
  await page.getByLabel('Setor responsável').selectOption({ label: 'Setor Alfa' })
  await page.getByLabel('Categoria').selectOption({ label: 'Elétrica' })
  await page.getByRole('combobox', { name: /^Local/ }).selectOption({ label: 'Bloco 2' })
  await page.getByRole('button', { name: 'Abrir OS' }).click()
  await expect(page).toHaveURL(/\/os\/(?!nova$)[^/]+$/)
  code = decodeURIComponent(new URL(page.url()).pathname.split('/').pop()!)
  expect(code).not.toBe('nova')
  await expect(page.getByText(title).first()).toBeVisible()
})

test('funcionário de outro setor não vê a OS', async ({ page }) => {
  await login(page, 'BETA')
  await page.goto(`/os/${code}`)
  await expect(page.getByRole('heading', { name: 'OS não encontrada' })).toBeVisible()
  await page.goto('/os')
  await expect(page.getByText(title)).toHaveCount(0)
})

test('funcionário do setor inicia, registra e conclui', async ({ page }) => {
  await login(page, 'ALFA')
  await page.goto('/os')
  await expect(page.getByText(title).first()).toBeVisible()
  await openDetail(page)
  await page.getByRole('button', { name: 'Iniciar execução' }).click()
  await expect(page.getByText('Execução iniciada.')).toBeVisible()
  await page.getByRole('button', { name: 'Concluir', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Concluir OS' })
  await sheet.getByLabel('Relatório de conclusão').fill('Lâmpada trocada e circuito testado. Tudo funcionando.')
  await sheet.getByRole('button', { name: 'Concluir OS' }).click()
  await expect(page.getByText('OS concluída.')).toBeVisible()
  // Funcionário não reabre: só gestor.
  await expect(page.getByRole('button', { name: 'Reabrir OS' })).toHaveCount(0)
})

test('gestor reabre a OS concluída com motivo', async ({ page }) => {
  await login(page, 'GESTOR')
  await openDetail(page)
  await page.getByRole('button', { name: 'Reabrir OS' }).click()
  const sheet = page.getByRole('dialog', { name: 'Reabrir OS' })
  await sheet.getByLabel('Motivo da reabertura').fill('A lâmpada voltou a falhar.')
  await sheet.getByRole('button', { name: 'Reabrir OS' }).click()
  await expect(page.getByText('OS reaberta.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Concluir', exact: true })).toBeVisible()
})
