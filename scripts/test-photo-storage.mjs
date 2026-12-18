// Teste HTTP do Storage de fotos das OS (Etapa 5) — somente Supabase LOCAL.
// Usa a Storage API real (Kong → storage) com sessões de usuários fictícios.
//
// Uso (as chaves vêm do `supabase status` local; nada é gravado em arquivo):
//   eval "$(npx supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=')"
//   API_URL=$API_URL ANON_KEY=$ANON_KEY SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY node scripts/test-photo-storage.mjs
//
// Cria usuários @teste.local com senhas aleatórias e uma OS fictícia; rode
// `npx supabase db reset` depois para limpar.
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'

const API = process.env.API_URL
const ANON = process.env.ANON_KEY
const SERVICE = process.env.SERVICE_ROLE_KEY
const CONTAINER = process.env.SUPABASE_DB_CONTAINER ?? 'supabase_db_OS_ARENA'
if (!API || !ANON || !SERVICE) throw new Error('Defina API_URL, ANON_KEY e SERVICE_ROLE_KEY do Supabase local.')
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(API)) throw new Error('Este teste só roda contra o Supabase local.')

const BUCKET = 'os-fotos'
let failures = 0
let passes = 0
function check(label, ok, detail = '') {
  if (ok) passes += 1
  else failures += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}${!ok && detail ? ` — ${detail}` : ''}`)
}

const sql = (query) =>
  execFileSync('docker', ['exec', CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-tAq', '-c', query], {
    encoding: 'utf8',
  }).trim()

async function createUser(label, role, sectorId) {
  const email = `foto-${label}-${Date.now()}@teste.local`
  const password = randomBytes(18).toString('base64url')
  const res = await fetch(`${API}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: SERVICE, authorization: `Bearer ${SERVICE}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  })
  if (!res.ok) throw new Error(`criar usuário ${label}: ${res.status} ${await res.text()}`)
  const { id } = await res.json()
  sql(`insert into public.profiles (id, full_name, role, sector_id, active, must_change_password)
       values ('${id}', 'Teste Foto ${label}', '${role}', ${sectorId ? `'${sectorId}'` : 'null'}, true, false)`)
  const login = await fetch(`${API}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!login.ok) throw new Error(`login ${label}: ${login.status}`)
  const { access_token: token } = await login.json()
  return { id, token }
}

const auth = (user) => ({ apikey: ANON, authorization: `Bearer ${user.token}` })

async function rpc(user, fn, args) {
  const res = await fetch(`${API}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { ...auth(user), 'content-type': 'application/json' },
    body: JSON.stringify(args),
  })
  const text = await res.text()
  return { ok: res.ok, status: res.status, body: text ? JSON.parse(text) : null }
}

async function upload(user, path, bytes, type, upsert = false) {
  const res = await fetch(`${API}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...auth(user), 'content-type': type, 'x-upsert': String(upsert) },
    body: bytes,
  })
  return res.status
}

const download = async (user, path) =>
  (await fetch(`${API}/storage/v1/object/authenticated/${BUCKET}/${path}`, { headers: auth(user) })).status

async function sign(user, path) {
  const res = await fetch(`${API}/storage/v1/object/sign/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...auth(user), 'content-type': 'application/json' },
    body: JSON.stringify({ expiresIn: 60 }),
  })
  const body = await res.json().catch(() => ({}))
  return { status: res.status, url: body.signedURL ? `${API}/storage/v1${body.signedURL}` : null }
}

async function remove(user, path) {
  const res = await fetch(`${API}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: { ...auth(user), 'content-type': 'application/json' },
    body: JSON.stringify({ prefixes: [path] }),
  })
  const body = await res.json().catch(() => [])
  return Array.isArray(body) ? body.length : 0
}

const objectExists = (path) =>
  sql(`select count(*) from storage.objects where bucket_id = '${BUCKET}' and name = '${path}'`) === '1'

// JPEG mínimo fictício (gerado aqui; nenhuma foto real).
const jpeg = (size = 2048) => {
  const b = Buffer.alloc(size, 0)
  b.set([0xff, 0xd8, 0xff, 0xe0], 0)
  b.set([0xff, 0xd9], size - 2)
  return b
}

async function reserve(user, wo, mime = 'image/jpeg', size = 2048) {
  const r = await rpc(user, 'wo_photo_reserve', { p_work_order_id: wo, p_mime_type: mime, p_size_bytes: size })
  return r.ok ? r.body[0] : null
}

// ---------------------------------------------------------------------------
const sectors = sql("select string_agg(id::text, ',' order by name) from public.sectors where active").split(',')
const [sectorA, sectorB] = sectors
const category = sql('select id from public.categories where active order by name limit 1')
const location = sql('select id from public.locations where active order by name limit 1')

const manager = await createUser('gestor', 'gestor', null)
const workerA = await createUser('func-a', 'funcionario', sectorA)
const workerB = await createUser('func-b', 'funcionario', sectorB)
const anon = { token: ANON }

const created = await rpc(manager, 'wo_create', {
  p_id: randomUUID(),
  p_title: 'OS fictícia de teste do Storage',
  p_description: 'Validação HTTP das policies de fotos.',
  p_category_id: category,
  p_sector_id: sectorA,
  p_location_id: location,
})
check('gestor abre OS fictícia', created.ok, JSON.stringify(created.body))
const wo = created.body[0].id

// Reserva + upload + confirmação pelo funcionário do setor.
const p1 = await reserve(workerA, wo)
check('funcionário do setor reserva foto', Boolean(p1))
check('upload na reserva própria', (await upload(workerA, p1.storage_path, jpeg(), 'image/jpeg')) === 200)
check('confirmação da foto', (await rpc(workerA, 'wo_photo_confirm', { p_photo_id: p1.id })).ok)

// Leitura.
check('funcionário do setor lê a foto', (await download(workerA, p1.storage_path)) === 200)
check('gestor lê a foto', (await download(manager, p1.storage_path)) === 200)
check('funcionário de outro setor NÃO lê', (await download(workerB, p1.storage_path)) !== 200)
check('anônimo NÃO lê', (await download(anon, p1.storage_path)) !== 200)
const publicRes = await fetch(`${API}/storage/v1/object/public/${BUCKET}/${p1.storage_path}`)
check('URL pública NÃO funciona (bucket privado)', publicRes.status !== 200)
const signedA = await sign(workerA, p1.storage_path)
check('URL assinada para quem tem acesso', signedA.status === 200 && Boolean(signedA.url))
check('URL assinada abre a imagem', signedA.url ? (await fetch(signedA.url)).status === 200 : false)
check('outro setor NÃO assina URL', (await sign(workerB, p1.storage_path)).url === null)

// Escrita indevida.
check('sobrescrever foto pronta é negado (sem UPDATE)', (await upload(workerA, p1.storage_path, jpeg(), 'image/jpeg', true)) !== 200)
check('upload fora de reserva é negado', (await upload(workerA, `${wo}/${randomUUID()}.jpg`, jpeg(), 'image/jpeg')) !== 200)
const p2 = await reserve(workerA, wo)
check('upload na reserva de outra pessoa é negado', (await upload(workerB, p2.storage_path, jpeg(), 'image/jpeg')) !== 200)
check('tipo não permitido é negado pelo bucket', (await upload(workerA, p2.storage_path, Buffer.from('texto'), 'text/plain')) !== 200)
check('arquivo > 5 MB é negado pelo bucket', (await upload(workerA, p2.storage_path, jpeg(5 * 1024 * 1024 + 1), 'image/jpeg')) !== 200)
check('reserva com tipo inválido é negada no banco', (await reserve(workerA, wo, 'image/gif')) === null)
check('reserva > 5 MB é negada no banco', (await reserve(workerA, wo, 'image/jpeg', 5 * 1024 * 1024 + 1)) === null)
check('outro setor não reserva', (await reserve(workerB, wo)) === null)

// Tipo divergente: upload PNG numa reserva JPEG não confirma.
check('upload PNG em reserva JPEG aceito pelo Storage', (await upload(workerA, p2.storage_path, jpeg(), 'image/png')) === 200)
const mismatch = await rpc(workerA, 'wo_photo_confirm', { p_photo_id: p2.id })
check('confirmação com tipo divergente é negada', !mismatch.ok && JSON.stringify(mismatch.body).includes('photo_type_invalid'))
check('desfazer reserva pendente libera a vaga', (await rpc(workerA, 'wo_photo_remove', { p_photo_id: p2.id })).ok)
check('autor apaga objeto da reserva desfeita', (await remove(workerA, p2.storage_path)) === 1 && !objectExists(p2.storage_path))

// Remoção: outro setor não apaga; autor remove e apaga; depois ninguém lê.
check('outro setor NÃO apaga objeto', (await remove(workerB, p1.storage_path)) === 0 && objectExists(p1.storage_path))
check('autor NÃO apaga objeto de foto pronta sem remover antes', (await remove(workerA, p1.storage_path)) === 0)
check('autor remove a foto (RPC)', (await rpc(workerA, 'wo_photo_remove', { p_photo_id: p1.id })).ok)
check('autor apaga o objeto da foto removida', (await remove(workerA, p1.storage_path)) === 1 && !objectExists(p1.storage_path))
check('foto removida não é lida', (await download(manager, p1.storage_path)) !== 200)

// Limite de 10 fotos prontas.
for (let i = 0; i < 10; i += 1) {
  const p = await reserve(workerA, wo)
  await upload(workerA, p.storage_path, jpeg(), 'image/jpeg')
  await rpc(workerA, 'wo_photo_confirm', { p_photo_id: p.id })
}
check('10 fotos prontas', sql(`select count(*) from public.work_order_photos where work_order_id = '${wo}' and status = 'ready'`) === '10')
check('11ª reserva é negada', (await reserve(workerA, wo)) === null)

console.log(`\n${passes} PASS, ${failures} FAIL`)
process.exit(failures === 0 ? 0 : 1)
