import { readFileSync, writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { login } from './helpers'

async function waitForController(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // Primeira visita: o SW ativa mas só controla a página após recarregar.
  await page.reload()
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
}

test('manifesto instalável', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest')
  expect(res.ok()).toBe(true)
  const m = await res.json()
  expect(m).toMatchObject({ id: '/', start_url: '/', scope: '/', display: 'standalone', lang: 'pt-BR', short_name: 'OS ARENA' })
  const sizes = m.icons.map((i: { sizes: string; purpose?: string }) => `${i.sizes}:${i.purpose ?? 'any'}`)
  expect(sizes).toEqual(expect.arrayContaining(['192x192:any', '512x512:any', '512x512:maskable']))
  for (const icon of m.icons) expect((await request.get(icon.src)).ok()).toBe(true)
})

test('service worker guarda só o shell, nunca dados do Supabase', async ({ page }) => {
  await login(page, 'GESTOR')
  await waitForController(page)
  await page.goto('/os')
  await expect(page.getByRole('heading', { name: 'Ordens de serviço', level: 1 })).toBeVisible()
  const urls = await page.evaluate(async () => {
    const all: string[] = []
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      for (const req of await cache.keys()) all.push(req.url)
    }
    return all
  })
  expect(urls.length).toBeGreaterThan(0)
  const api = process.env.E2E_API_URL!
  expect(urls.filter((u) => u.startsWith(api) || /rest\/v1|auth\/v1|storage\/v1/.test(u))).toEqual([])
  expect(urls.every((u) => u.startsWith('http://localhost:4173/'))).toBe(true)
})

test('aberto sem rede, o shell carrega e avisa que está offline', async ({ page, context }) => {
  await login(page, 'GESTOR')
  await waitForController(page)
  await context.setOffline(true)
  await page.goto('/os')
  // O HTML/JS vêm do cache do SW; os dados não: aviso claro e opção de tentar de novo.
  await expect(page.getByRole('status').filter({ hasText: 'Sem conexão' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText('Não foi possível falar com o servidor. Verifique a conexão e tente novamente.')
  await context.setOffline(false)
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.getByRole('heading', { name: 'Ordens de serviço', level: 1 })).toBeVisible()
})

test('nova versão só é aplicada quando o usuário aceita', async ({ page }) => {
  await page.goto('/login')
  await waitForController(page)
  const swPath = 'dist/sw.js'
  const original = readFileSync(swPath, 'utf8')
  try {
    // Simula um deploy: o sw.js muda de bytes e o navegador encontra a versão nova.
    writeFileSync(swPath, `${original}\n// e2e-nova-versao ${Date.now()}\n`)
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration()
      await reg?.update()
    })
    const prompt = page.getByTestId('pwa-update')
    await expect(prompt).toBeVisible()
    await expect(prompt).toContainText('Nova versão disponível.')
    const before = await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)
    await page.getByRole('button', { name: 'Depois' }).click()
    await expect(prompt).toHaveCount(0)
    expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toBe(before)
    // Aceitar: o SW novo assume e a página recarrega.
    await page.reload()
    await expect(page.getByTestId('pwa-update')).toBeVisible()
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Atualizar agora' }).click()])
    await expect(page.getByTestId('pwa-update')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  } finally {
    writeFileSync(swPath, original)
  }
})
