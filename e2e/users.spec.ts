// PT-06: gestão de usuários pela interface, usando a Edge Function admin-users no Supabase local.
// A senha temporária é lida da tela e fica só na memória do teste.
import { expect, test, type Page } from '@playwright/test'
import { login } from './helpers'

test.describe.configure({ mode: 'serial' })

const run = Date.now().toString(36)
const email = `e2e-pt06-${run}@teste.local`
const name = `Funcionário PT06 ${run}`
const renamed = `Funcionária PT06 ${run}`
let temporary = ''
let userPath = ''

async function loginAs(page: Page, address: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(address)
  await page.getByLabel('Senha', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

test('gestor cria funcionário com setor e recebe senha temporária uma vez', async ({ page }) => {
  await login(page, 'GESTOR')
  await page.goto('/usuarios')
  await expect(page.getByText('Tela de demonstração')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Funcionários' })).toBeVisible()

  await page.getByRole('button', { name: 'Novo usuário' }).click()
  const dialog = page.getByRole('dialog', { name: 'Novo usuário' })
  await dialog.getByLabel('Nome').fill(name)
  await dialog.getByLabel('E-mail').fill(email)
  // Funcionário sem setor é barrado antes de chamar o servidor.
  await dialog.getByRole('button', { name: 'Criar usuário' }).click()
  await expect(dialog.getByText('Funcionário precisa pertencer a um setor.')).toBeVisible()
  await dialog.getByLabel('Setor').selectOption({ label: 'Setor Alfa' })
  await dialog.getByRole('button', { name: 'Criar usuário' }).click()

  const done = page.getByRole('dialog', { name: 'Usuário criado' })
  await expect(done.getByTestId('temp-email')).toHaveText(email)
  temporary = (await done.getByTestId('temp-password').textContent())?.trim() ?? ''
  expect(temporary.length).toBeGreaterThanOrEqual(12)
  // Navegador que bloqueia a área de transferência: o botão avisa e deixa a senha selecionada.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('blocked')) },
    })
    document.execCommand = () => false
  })
  await done.getByRole('button', { name: 'Copiar senha' }).click()
  await expect(done.getByRole('alert')).toContainText('não permitiu copiar')
  expect(await page.evaluate(() => window.getSelection()?.toString().trim())).toBe(temporary)
  await done.getByRole('button', { name: 'Concluir' }).click()

  const row = page.getByRole('link', { name: new RegExp(name) })
  await expect(row).toContainText('Setor Alfa')
  await expect(row).toContainText('Troca de senha pendente')
  await row.click()
  await expect(page).toHaveURL(/\/usuarios\/[0-9a-f-]{36}$/)
  userPath = new URL(page.url()).pathname
})

test('e-mail repetido mostra o erro do servidor', async ({ page }) => {
  await login(page, 'GESTOR')
  await page.goto('/usuarios')
  await page.getByRole('button', { name: 'Novo usuário' }).click()
  const dialog = page.getByRole('dialog', { name: 'Novo usuário' })
  await dialog.getByLabel('Nome').fill('Outro Nome Fictício')
  await dialog.getByLabel('E-mail').fill(email)
  await dialog.getByLabel('Setor').selectOption({ label: 'Setor Beta' })
  await dialog.getByRole('button', { name: 'Criar usuário' }).click()
  await expect(dialog.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Usuário criado' })).toHaveCount(0)
})

test('gestor edita nome e move o funcionário para outro setor', async ({ page }) => {
  await login(page, 'GESTOR')
  await page.goto(userPath)
  const form = page.getByRole('form', { name: 'Editar cadastro' })
  await form.getByLabel('Nome').fill(renamed)
  await form.getByLabel('Setor').selectOption({ label: 'Setor Beta' })
  await form.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByRole('heading', { name: renamed })).toBeVisible()
  await page.reload()
  await expect(page.locator('select[name="sectorId"] option:checked')).toHaveText('Setor Beta')
})

test('primeiro acesso exige trocar a senha temporária e respeita o novo setor', async ({ page }) => {
  await loginAs(page, email, temporary)
  await expect(page).toHaveURL(/\/trocar-senha$/)
  const nova = `Nova${run}senhaPT06`
  await page.getByLabel('Nova senha', { exact: true }).fill(nova)
  await page.getByLabel('Confirme a nova senha').fill(nova)
  await page.getByRole('button', { name: 'Salvar nova senha' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Funcionário de Setor Beta').first()).toBeVisible()
  temporary = nova
})

test('gestor vê a troca concluída e desativa; o funcionário não entra mais', async ({ page, browser }) => {
  await login(page, 'GESTOR')
  await page.goto(userPath)
  await expect(page.getByTestId('user-status')).toHaveText('Ativo')
  await page.getByRole('button', { name: 'Desativar usuário' }).click()
  await expect(page.getByTestId('user-status')).toHaveText(/Inativo/)
  await expect(page.getByRole('button', { name: 'Reativar usuário' })).toBeVisible()

  const other = await browser.newContext()
  const staff = await other.newPage()
  await loginAs(staff, email, temporary)
  await expect(staff.getByRole('alert')).toBeVisible()
  await expect(staff).toHaveURL(/\/login$/)
  await other.close()

  await page.goto('/usuarios')
  await expect(page.getByRole('link', { name: new RegExp(renamed) })).toContainText('Inativo')
})

test('gestor reativa e o funcionário volta a entrar', async ({ page, browser }) => {
  await login(page, 'GESTOR')
  await page.goto(userPath)
  await page.getByRole('button', { name: 'Reativar usuário' }).click()
  await expect(page.getByTestId('user-status')).toHaveText('Ativo')

  const other = await browser.newContext()
  const staff = await other.newPage()
  await loginAs(staff, email, temporary)
  await expect(staff).toHaveURL(/\/$/)
  await other.close()
})

test('gestor não pode desativar nem editar o próprio cadastro pela tela', async ({ page }) => {
  await login(page, 'GESTOR')
  // Id do próprio gestor, lido da sessão salva pelo supabase-js (há gestores de execuções anteriores no banco local).
  const selfId = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('sb-') && k.endsWith('-auth-token'))
    return key ? (JSON.parse(localStorage.getItem(key) ?? '{}') as { user?: { id?: string } }).user?.id : undefined
  })
  expect(selfId).toBeTruthy()
  await page.goto(`/usuarios/${selfId}`)
  await expect(page.getByText('Este é o seu cadastro')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Desativar usuário' })).toHaveCount(0)
  await expect(page.getByRole('form', { name: 'Editar cadastro' })).toHaveCount(0)
})
