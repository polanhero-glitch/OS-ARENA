// PT-04 — isolamento RLS entre setores, ponta a ponta via API (PostgREST + Auth + Edge Function).
// Uso: npx supabase start && npx supabase db reset && node scripts/test-rls-sector-isolation.mjs
// Depois: npx supabase db reset  (apaga todos os dados fictícios criados aqui).
//
// SOMENTE Supabase LOCAL: recusa qualquer host que não seja 127.0.0.1/localhost.
// Contas fictícias @teste.local; senhas geradas e mantidas só em memória (nunca impressas nem gravadas).
// Fluxo suportado: gestor via bootstrap_first_manager (como scripts/bootstrap-first-manager.mjs);
// funcionários criados pelo gestor via Edge Function admin-users; OS abertas pelo gestor via wo_create.
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'
const status = Object.fromEntries(
  execFileSync(npx, ['supabase', 'status', '-o', 'env'], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
    .split(/\r?\n/)
    .map((l) => l.match(/^([A-Z_0-9]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
)
const API = status.API_URL
if (!API || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(API)) {
  console.error('Supabase local não encontrado. Este teste nunca usa projeto remoto.')
  process.exit(1)
}
const ANON = status.PUBLISHABLE_KEY || status.ANON_KEY
const SERVICE = status.SECRET_KEY || status.SERVICE_ROLE_KEY

const opts = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(API, SERVICE, opts)
const newPassword = () => `Pt04${randomBytes(12).toString('base64url')}9a`

const results = []
const check = (id, desc, ok, detail = '') => {
  results.push({ id, desc, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${desc}${detail ? `  [${detail}]` : ''}`)
}
const errMsg = (e) => (e ? `${e.code ?? ''} ${e.message ?? ''}`.trim() : '')

async function login(email, password) {
  const c = createClient(API, ANON, opts)
  const { data, error } = await c.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`login ${email}: ${error.message}`)
  return { client: c, token: data.session.access_token, userId: data.user.id }
}
async function firstAccess(email, tempPassword) {
  const s = await login(email, tempPassword)
  const { error } = await s.client.auth.updateUser({ password: newPassword() })
  if (error) throw new Error(`troca de senha ${email}: ${error.message}`)
  const { data: prof } = await s.client.from('profiles').select('must_change_password').eq('id', s.userId).single()
  if (prof?.must_change_password !== false) throw new Error(`must_change_password não zerou para ${email}`)
  return s
}

// --- 0. Ambiente limpo -----------------------------------------------------
{
  const { count } = await admin.from('profiles').select('*', { count: 'exact', head: true })
  if (count !== 0) {
    console.error('Banco local não está vazio. Rode `npx supabase db reset` antes.')
    process.exit(1)
  }
}

// --- 1. Gestor (bootstrap local) --------------------------------------------
const gEmail = 'gestor.pt04@teste.local'
const gTemp = newPassword()
const { data: gUser, error: gErr } = await admin.auth.admin.createUser({ email: gEmail, password: gTemp, email_confirm: true })
if (gErr) throw gErr
{
  const { error } = await admin.rpc('bootstrap_first_manager', { p_user_id: gUser.user.id, p_full_name: 'Gestor PT04' })
  if (error) throw error
}
const G = await firstAccess(gEmail, gTemp)

// Catálogos ativos (vistos pelo gestor)
const { data: sectors } = await G.client.from('sectors').select('id,name,active').eq('active', true).order('name')
const alfa = sectors.find((s) => s.name === 'Setor Alfa')
const beta = sectors.find((s) => s.name === 'Setor Beta')
const { data: cats } = await G.client.from('categories').select('id').eq('active', true).limit(1)
const { data: locs } = await G.client.from('locations').select('id').eq('active', true).limit(1)

// --- 2. Funcionários via Edge Function admin-users ---------------------------
async function createEmployee(email, fullName, sectorId) {
  const res = await fetch(`${API}/functions/v1/admin-users`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${G.token}`, apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create', email, full_name: fullName, role: 'funcionario', sector_id: sectorId }),
  })
  const body = await res.json()
  if (res.status !== 201 || !body.ok) throw new Error(`admin-users create ${email}: ${res.status} ${body.error}`)
  return firstAccess(email, body.temporary_password)
}
const A = await createEmployee('func.alfa.pt04@teste.local', 'Funcionário Alfa PT04', alfa.id)
const B = await createEmployee('func.beta.pt04@teste.local', 'Funcionário Beta PT04', beta.id)
check('SETUP-1', 'gestor + 2 funcionários criados (admin-users), senhas trocadas', true,
  `A→${alfa.name}, B→${beta.name}`)

// --- 3. Duas OS fictícias abertas pelo gestor --------------------------------
async function openWO(title, sectorId) {
  const { data, error } = await G.client.rpc('wo_create', {
    p_id: randomUUID(), p_title: title, p_description: 'OS fictícia do teste PT-04.',
    p_category_id: cats[0].id, p_sector_id: sectorId, p_location_id: locs[0].id,
  })
  if (error) throw error
  return data[0]
}
const woA = await openWO('PT04 OS Alfa (fictícia)', alfa.id)
const woB = await openWO('PT04 OS Beta (fictícia)', beta.id)
check('SETUP-2', 'gestor abre OS no Setor Alfa e no Setor Beta', true, `${woA.code}, ${woB.code}`)

const versionOf = async (id) => (await G.client.from('work_orders').select('version').eq('id', id).single()).data.version

// --- 4. Leitura --------------------------------------------------------------
for (const [who, S, own, other] of [['A', A, woA, woB], ['B', B, woB, woA]]) {
  const { data: list } = await S.client.from('work_orders').select('id,code,sector_id')
  check(`R-${who}1`, `funcionário ${who} lista só a OS do próprio setor`,
    list.length === 1 && list[0].id === own.id, `vê: ${list.map((w) => w.code).join(', ') || 'nenhuma'}`)
  const { data: byId } = await S.client.from('work_orders').select('id').eq('id', other.id)
  check(`R-${who}2`, `funcionário ${who} não lê a OS do outro setor pelo id`, byId.length === 0, `linhas: ${byId.length}`)
  const { data: ev } = await S.client.from('work_order_events').select('id').eq('work_order_id', other.id)
  check(`R-${who}3`, `funcionário ${who} não lê eventos da OS do outro setor`, ev.length === 0, `linhas: ${ev.length}`)
  const { data: evOwn } = await S.client.from('work_order_events').select('id').eq('work_order_id', own.id)
  check(`R-${who}4`, `funcionário ${who} lê eventos da própria OS`, evOwn.length > 0, `linhas: ${evOwn.length}`)
  const { data: names, error: nErr } = await S.client.rpc('wo_actor_names', { p_work_order_id: other.id })
  check(`R-${who}5`, `funcionário ${who} não obtém nomes de atores da OS do outro setor`,
    !!nErr || (names ?? []).length === 0, errMsg(nErr) || `linhas: ${(names ?? []).length}`)
  const { data: cand, error: cErr } = await S.client.rpc('wo_participant_candidates', { p_work_order_id: other.id })
  check(`R-${who}6`, `funcionário ${who} não lista candidatos da OS do outro setor`,
    !!cErr || (cand ?? []).length === 0, errMsg(cErr) || `linhas: ${(cand ?? []).length}`)
  const { data: profs } = await S.client.from('profiles').select('id')
  check(`R-${who}7`, `funcionário ${who} lê apenas o próprio perfil`, profs.length === 1 && profs[0].id === S.userId,
    `linhas: ${profs.length}`)
}
{
  const { data: list } = await G.client.from('work_orders').select('id,code')
  const ids = new Set(list.map((w) => w.id))
  check('R-G1', 'gestor lista as OS dos dois setores', ids.has(woA.id) && ids.has(woB.id), `vê: ${list.map((w) => w.code).join(', ')}`)
  const { data: ev } = await G.client.from('work_order_events').select('work_order_id').in('work_order_id', [woA.id, woB.id])
  const evIds = new Set(ev.map((e) => e.work_order_id))
  check('R-G2', 'gestor lê eventos das OS dos dois setores', evIds.has(woA.id) && evIds.has(woB.id), `linhas: ${ev.length}`)
}

// --- 5. Execução bloqueada no outro setor (versão correta, para isolar a regra de acesso) ---
async function expectBlocked(id, who, S, fn, args) {
  const { error } = await S.client.rpc(fn, args)
  check(id, `funcionário ${who}: ${fn} na OS do outro setor é bloqueado`, !!error, errMsg(error) || 'SEM ERRO')
}
for (const [who, S, other] of [['A', A, woB], ['B', B, woA]]) {
  const v = await versionOf(other.id)
  await expectBlocked(`X-${who}1`, who, S, 'wo_start', { p_id: other.id, p_expected_version: v })
  await expectBlocked(`X-${who}2`, who, S, 'wo_save_execution', { p_id: other.id, p_expected_version: v, p_diagnosis: 'x', p_observations: 'x' })
  await expectBlocked(`X-${who}3`, who, S, 'wo_complete', { p_id: other.id, p_expected_version: v, p_summary: 'x' })
  await expectBlocked(`X-${who}4`, who, S, 'wo_pause', { p_id: other.id, p_expected_version: v, p_reason: 'x' })
  await expectBlocked(`X-${who}5`, who, S, 'wo_add_material', { p_work_order_id: other.id, p_description: 'x', p_unit: 'un', p_quantity: 1 })
  await expectBlocked(`X-${who}6`, who, S, 'wo_add_participant', { p_work_order_id: other.id, p_user_id: S.userId })
  await expectBlocked(`X-${who}7`, who, S, 'wo_photo_reserve', { p_work_order_id: other.id, p_mime_type: 'image/jpeg', p_size_bytes: 1000 })
  // Escrita direta na tabela (sem RPC)
  const { data: upd, error: uErr } = await S.client.from('work_orders').update({ title: 'invadido' }).eq('id', other.id).select('id')
  check(`X-${who}8`, `funcionário ${who}: UPDATE direto na OS do outro setor é bloqueado`, !!uErr || (upd ?? []).length === 0,
    errMsg(uErr) || `linhas: ${(upd ?? []).length}`)
  // Funcionário não abre nem cancela OS (exclusivo do gestor)
  const { error: cErr } = await S.client.rpc('wo_create', {
    p_id: randomUUID(), p_title: 'indevida', p_description: 'x', p_category_id: cats[0].id,
    p_sector_id: S === A ? alfa.id : beta.id, p_location_id: locs[0].id,
  })
  check(`X-${who}9`, `funcionário ${who}: abrir OS (mesmo no próprio setor) é bloqueado`, !!cErr, errMsg(cErr) || 'SEM ERRO')
}
{
  const vA = await versionOf(woA.id)
  const { error } = await A.client.rpc('wo_cancel', { p_id: woA.id, p_expected_version: vA, p_reason: 'x' })
  check('X-A10', 'funcionário A: cancelar a própria OS é bloqueado (só gestor)', !!error, errMsg(error) || 'SEM ERRO')
}
{
  const { data: unchanged } = await G.client.from('work_orders').select('id,status,title,version').in('id', [woA.id, woB.id])
  const ok = unchanged.every((w) => w.status === 'aberta' && !w.title.includes('invadido'))
  check('X-ALL', 'após as tentativas cruzadas as duas OS seguem intactas (status aberta, título original)', ok,
    unchanged.map((w) => `${w.status}/v${w.version}`).join(', '))
}

// --- 6. Execução permitida no próprio setor ---------------------------------
async function expectOk(id, desc, S, fn, args) {
  const { data, error } = await S.client.rpc(fn, args)
  check(id, desc, !error, errMsg(error))
  return data
}
for (const [who, S, own] of [['A', A, woA], ['B', B, woB]]) {
  let v = await versionOf(own.id)
  await expectOk(`E-${who}1`, `funcionário ${who}: inicia a OS do próprio setor`, S, 'wo_start', { p_id: own.id, p_expected_version: v })
  v = await versionOf(own.id)
  await expectOk(`E-${who}2`, `funcionário ${who}: registra diagnóstico/observações`, S, 'wo_save_execution',
    { p_id: own.id, p_expected_version: v, p_diagnosis: 'Diagnóstico fictício', p_observations: 'Observação fictícia' })
  await expectOk(`E-${who}3`, `funcionário ${who}: adiciona material`, S, 'wo_add_material',
    { p_work_order_id: own.id, p_description: 'Material fictício', p_unit: 'un', p_quantity: 2 })
  v = await versionOf(own.id)
  await expectOk(`E-${who}4`, `funcionário ${who}: conclui a OS do próprio setor`, S, 'wo_complete',
    { p_id: own.id, p_expected_version: v, p_summary: 'Conclusão fictícia PT-04' })
  const { data: hist, error: hErr } = await S.client.rpc('wo_individual_history', {})
  check(`E-${who}5`, `funcionário ${who}: histórico individual mostra só a própria OS`,
    !hErr && hist.length >= 1 && hist.every((h) => (h.work_order_id ?? h.id) === own.id),
    errMsg(hErr) || `linhas: ${hist.length}`)
}
{
  const { data: h, error } = await A.client.rpc('wo_individual_history', { p_user_id: B.userId })
  check('X-A11', 'funcionário A: histórico individual de B é bloqueado', !!error || (h ?? []).length === 0,
    errMsg(error) || `linhas: ${(h ?? []).length}`)
}

// --- 7. Gestor atua nos dois setores ----------------------------------------
for (const [label, wo] of [['Alfa', woA], ['Beta', woB]]) {
  const v = await versionOf(wo.id)
  await expectOk(`G-${label}1`, `gestor reabre a OS do Setor ${label}`, G, 'wo_reopen', { p_id: wo.id, p_expected_version: v, p_reason: 'Reabertura fictícia PT-04' })
  await expectOk(`G-${label}2`, `gestor adiciona material na OS do Setor ${label}`, G, 'wo_add_material',
    { p_work_order_id: wo.id, p_description: 'Material do gestor', p_unit: 'un', p_quantity: 1 })
  const { data: comp } = await G.client.from('work_order_completions').select('id').eq('work_order_id', wo.id)
  check(`G-${label}3`, `gestor lê a conclusão registrada na OS do Setor ${label}`, (comp ?? []).length >= 1, `linhas: ${(comp ?? []).length}`)
}
{
  const { data: hb, error } = await G.client.rpc('wo_individual_history', { p_user_id: B.userId })
  check('G-H', 'gestor consulta histórico individual de um funcionário de outro setor', !error && hb.length >= 1,
    errMsg(error) || `linhas: ${hb.length}`)
}

// --- Resumo ------------------------------------------------------------------
const failed = results.filter((r) => !r.ok)
console.log(`\nResumo: ${results.length - failed.length}/${results.length} verificações aprovadas.`)
console.log('Limpe o banco local com: npx supabase db reset')
process.exit(failed.length ? 1 : 0)
