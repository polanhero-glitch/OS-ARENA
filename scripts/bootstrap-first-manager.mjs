// Bootstrap do primeiro gestor — SOMENTE ambiente local (Supabase CLI).
//
// Uso (PowerShell), com o stack local rodando:
//   $env:SUPABASE_URL = 'http://127.0.0.1:54321'
//   $env:SUPABASE_SECRET_KEY = '<chave secreta local exibida por `npx supabase status`>'
//   node scripts/bootstrap-first-manager.mjs --email gestor@exemplo.test --name "Gestor Teste"
//
// - Recusa URLs que não sejam localhost/127.0.0.1.
// - Falha se já existir qualquer gestor (regra no banco: bootstrap_first_manager).
// - Gera senha temporária forte e a exibe uma única vez no terminal; o gestor
//   é obrigado a trocá-la no primeiro acesso.
// - Se o perfil não puder ser criado, a conta Auth é removida (sem órfãos).
// - Não grava nada em disco e não registra a chave.
import { createClient } from '@supabase/supabase-js'
import { randomInt } from 'node:crypto'
import { parseArgs } from 'node:util'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'

function fail(message) {
  console.error(`Erro: ${message}`)
  process.exit(1)
}

function generatePassword(length = 16) {
  for (;;) {
    let value = ''
    for (let i = 0; i < length; i += 1) value += ALPHABET[randomInt(ALPHABET.length)]
    if (/[A-Za-z]/.test(value) && /\d/.test(value)) return value
  }
}

const { values } = parseArgs({
  options: { email: { type: 'string' }, name: { type: 'string' } },
})

const email = values.email?.trim().toLowerCase() ?? ''
const fullName = values.name?.trim().replace(/\s+/g, ' ') ?? ''
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('informe --email válido.')
if (fullName.length < 2 || fullName.length > 80) fail('informe --name com 2 a 80 caracteres.')

const url = process.env.SUPABASE_URL ?? ''
const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
if (!url || !secretKey) fail('defina SUPABASE_URL e SUPABASE_SECRET_KEY do ambiente local.')

let host
try {
  host = new URL(url).hostname
} catch {
  fail('SUPABASE_URL inválida.')
}
if (!LOCAL_HOSTS.has(host) && host !== '::1') {
  fail('este script só roda contra o Supabase local (localhost/127.0.0.1).')
}

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const password = generatePassword()
const { data: created, error: createError } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
})
if (createError || !created?.user) fail(`não foi possível criar a conta Auth (${createError?.code ?? 'desconhecido'}).`)

const userId = created.user.id
const { error: rpcError } = await admin.rpc('bootstrap_first_manager', {
  p_user_id: userId,
  p_full_name: fullName,
})

if (rpcError) {
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId)
  const reason = rpcError.message === 'manager_already_exists' ? 'já existe gestor cadastrado' : 'falha ao criar o perfil'
  if (deleteError) {
    fail(`${reason}; a conta Auth ${userId} ficou órfã e deve ser removida no Studio local.`)
  }
  fail(`${reason}; a conta Auth foi removida.`)
}

console.log('Primeiro gestor criado no ambiente local.')
console.log(`E-mail: ${email}`)
console.log(`Senha temporária (exibida uma única vez): ${password}`)
console.log('No primeiro acesso, o app exigirá a troca de senha.')
