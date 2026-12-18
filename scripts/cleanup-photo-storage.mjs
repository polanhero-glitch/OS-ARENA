// Rotina MANUAL de limpeza de fotos das OS (Etapa 5) — somente Supabase LOCAL.
// Não é agendada, não usa serviço externo nem projeto remoto.
//
// O que faz:
//   1. Expira reservas `pending` com mais de 30 min (private.wo_photo_expire_reservations),
//      marcando-as como `removed` (metadados preservados como trilha).
//   2. Procura objetos do bucket privado `os-fotos` cujo metadado está `removed`
//      (reserva expirada ou foto removida) e apaga esses objetos pela Storage API.
//   Nunca apaga objetos de fotos `ready` ou de reservas ainda válidas, nem linhas de metadados.
//
// Por padrão roda em simulação (só lista). Use --apply para executar.
//   eval "$(npx supabase status -o env | grep -E '^(API_URL|SERVICE_ROLE_KEY)=')"
//   API_URL=$API_URL SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY node scripts/cleanup-photo-storage.mjs [--apply]
import { execFileSync } from 'node:child_process'

const API = process.env.API_URL
const SERVICE = process.env.SERVICE_ROLE_KEY
const CONTAINER = process.env.SUPABASE_DB_CONTAINER ?? 'supabase_db_OS_ARENA'
const APPLY = process.argv.includes('--apply')
const BUCKET = 'os-fotos'

if (!API || !SERVICE) throw new Error('Defina API_URL e SERVICE_ROLE_KEY do Supabase local.')
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(API)) throw new Error('Esta rotina só roda contra o Supabase local.')

const sql = (query) =>
  execFileSync('docker', ['exec', CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-tAq', '-c', query], {
    encoding: 'utf8',
  }).trim()

// Objetos existentes no bucket cujo metadado está `removed`.
const ORPHANS_QUERY = `
  select o.name from storage.objects o
  join public.work_order_photos ph on ph.storage_path = o.name
  where o.bucket_id = '${BUCKET}' and ph.status = 'removed'
  order by o.name`

const pendingExpired = sql(
  `select count(*) from public.work_order_photos where status = 'pending' and created_at <= now() - private.photo_reservation_ttl()`,
)
console.log(`Reservas pendentes expiradas: ${pendingExpired}`)
if (APPLY) console.log(`Reservas marcadas como removed: ${sql('select private.wo_photo_expire_reservations()')}`)

const listOrphans = () => sql(ORPHANS_QUERY).split('\n').filter(Boolean)
let orphans = listOrphans()
console.log(`Objetos de fotos removidas ainda no Storage: ${orphans.length}`)
for (const name of orphans) console.log(`  - ${name}`)

if (!APPLY) {
  console.log('Simulação: nada foi alterado. Use --apply para executar.')
  process.exit(0)
}

for (let i = 0; i < orphans.length; i += 100) {
  const prefixes = orphans.slice(i, i + 100)
  const res = await fetch(`${API}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE, authorization: `Bearer ${SERVICE}`, 'content-type': 'application/json' },
    body: JSON.stringify({ prefixes }),
  })
  if (!res.ok) throw new Error(`Falha ao apagar objetos: HTTP ${res.status} ${await res.text()}`)
}

orphans = listOrphans()
console.log(`Objetos restantes após a limpeza: ${orphans.length}`)
if (orphans.length > 0) process.exit(1)
