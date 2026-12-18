// Cria usuários fictícios (@teste.local, senhas aleatórias) no Supabase LOCAL para os E2E.
// As credenciais ficam só em variáveis de ambiente do processo de teste; nada vai para arquivo.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'

const CONTAINER = process.env.SUPABASE_DB_CONTAINER ?? 'supabase_db_OS_ARENA'

const sql = (query: string) =>
  execFileSync('docker', ['exec', CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-tAq', '-c', query], {
    encoding: 'utf8',
  }).trim()

type Spec = { key: string; name: string; role: 'gestor' | 'funcionario'; sector?: string; mustChange?: boolean }

const USERS: Spec[] = [
  { key: 'GESTOR', name: 'Gestora E2E', role: 'gestor' },
  { key: 'ALFA', name: 'Funcionário Alfa E2E', role: 'funcionario', sector: 'Setor Alfa' },
  { key: 'NOVO', name: 'Funcionário Novo E2E', role: 'funcionario', sector: 'Setor Alfa', mustChange: true },
  { key: 'BETA', name: 'Funcionária Beta E2E', role: 'funcionario', sector: 'Setor Beta' },
]

export default async function globalSetup() {
  const api = process.env.E2E_API_URL
  const service = process.env.E2E_SERVICE_KEY
  if (!api || !service) throw new Error('Rode os E2E com `npm run test:e2e` (lê as chaves do Supabase local).')
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(api)) throw new Error('E2E só roda contra o Supabase local.')

  const run = Date.now().toString(36)
  for (const u of USERS) {
    const email = `e2e-${u.key.toLowerCase()}-${run}@teste.local`
    const password = `${randomBytes(15).toString('base64url')}a1`
    const res = await fetch(`${api}/auth/v1/admin/users`, {
      method: 'POST',
      headers: { apikey: service, authorization: `Bearer ${service}`, 'content-type': 'application/json' },
      body: JSON.stringify({ email, password, email_confirm: true }),
    })
    if (!res.ok) throw new Error(`criar usuário ${u.key}: ${res.status} ${await res.text()}`)
    const { id } = (await res.json()) as { id: string }
    const sector = u.sector ? `(select id from public.sectors where name = '${u.sector}')` : 'null'
    sql(`insert into public.profiles (id, full_name, role, sector_id, active, must_change_password)
         values ('${id}', '${u.name}', '${u.role}', ${sector}, true, ${u.mustChange ? 'true' : 'false'})`)
    process.env[`E2E_${u.key}_EMAIL`] = email
    process.env[`E2E_${u.key}_PASSWORD`] = password
  }
}
