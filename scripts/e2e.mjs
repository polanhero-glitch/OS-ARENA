// Roda os testes E2E (Playwright) contra o build de produção servido localmente e o Supabase LOCAL.
// Uso: npm run test:e2e  (exige `npx supabase start` e Chrome ou Edge instalados)
//
// As chaves vêm de `supabase status` e ficam só na memória deste processo: nada é gravado em arquivo.
// O build usa apenas a URL local e a chave publicável; a chave secreta vai só para o setup dos testes
// (criação de usuários fictícios @teste.local). Depois rode `npx supabase db reset` para limpar.
import { execFileSync, spawnSync } from 'node:child_process'

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const shell = process.platform === 'win32'

const status = Object.fromEntries(
  execFileSync(npx, ['supabase', 'status', '-o', 'env'], { encoding: 'utf8', shell, stdio: ['ignore', 'pipe', 'ignore'] })
    .split(/\r?\n/)
    .map((line) => line.match(/^([A-Z_0-9]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
)
const api = status.API_URL
if (!api || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api)) {
  console.error('Supabase local não encontrado. Rode `npx supabase start`. Este teste nunca usa projeto remoto.')
  process.exit(1)
}
const publishable = status.PUBLISHABLE_KEY || status.ANON_KEY

const env = {
  ...process.env,
  VITE_SUPABASE_URL: api,
  VITE_SUPABASE_PUBLISHABLE_KEY: publishable,
  VITE_DEMO_MODE: 'false',
  E2E_API_URL: api,
  E2E_ANON_KEY: status.ANON_KEY,
  E2E_SERVICE_KEY: status.SERVICE_ROLE_KEY,
}

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env, shell })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

if (!process.argv.includes('--no-build')) run(npm, ['run', 'build'])

// Logo após `supabase db reset` o Auth ainda está reiniciando: espera ficar saudável.
for (let i = 0; ; i++) {
  try {
    const res = await fetch(`${api}/auth/v1/health`, { headers: { apikey: env.E2E_ANON_KEY } })
    if (res.ok) break
  } catch {
    // ainda subindo
  }
  if (i >= 30) {
    console.error('Auth local não respondeu em 30 s. Rode `npx supabase status`.')
    process.exit(1)
  }
  await new Promise((r) => setTimeout(r, 1000))
}
run(npx, ['playwright', 'test', ...process.argv.slice(2).filter((a) => a !== '--no-build')])
