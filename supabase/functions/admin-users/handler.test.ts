// Testes unitários da Edge Function admin-users (dependências simuladas, dados fictícios).
// Execução: deno test supabase/functions/admin-users/handler.test.ts
import { assert, assertEquals, assertFalse } from '@std/assert'
import { type AdminDeps, createHandler, generateTemporaryPassword, ruleKey } from './handler.ts'

const MANAGER = '00000000-0000-4000-8000-0000000000a1'
const INACTIVE_MANAGER = '00000000-0000-4000-8000-0000000000a2'
const STAFF = '00000000-0000-4000-8000-0000000000b1'
const NEW_USER = '00000000-0000-4000-8000-0000000000c1'
const SECTOR = '00000000-0000-4000-8000-0000000000d1'
const ORIGIN = 'http://localhost:5173'

const TOKENS: Record<string, string> = {
  'jwt-manager': MANAGER,
  'jwt-inactive-manager': INACTIVE_MANAGER,
  'jwt-staff': STAFF,
}

interface Calls {
  rpc: { fn: string; args: Record<string, unknown> }[]
  created: string[]
  deleted: string[]
  banned: { id: string; banned: boolean }[]
  passwords: string[]
}

function setup(overrides: Partial<AdminDeps> = {}) {
  const calls: Calls = { rpc: [], created: [], deleted: [], banned: [], passwords: [] }
  const deps: AdminDeps = {
    allowedOrigins: [ORIGIN],
    generatePassword: () => 'TempPass2345abcd',
    getUserIdFromJwt: (jwt) => Promise.resolve(TOKENS[jwt] ?? null),
    isActiveManager: (id) => Promise.resolve(id === MANAGER),
    rpc: (fn, args) => {
      calls.rpc.push({ fn, args })
      return Promise.resolve({ data: { id: args.p_user_id }, error: null })
    },
    createAuthUser: (email) => {
      calls.created.push(email)
      return Promise.resolve({ id: NEW_USER })
    },
    deleteAuthUser: (id) => {
      calls.deleted.push(id)
      return Promise.resolve(true)
    },
    setPassword: (id) => {
      calls.passwords.push(id)
      return Promise.resolve(true)
    },
    setBanned: (id, banned) => {
      calls.banned.push({ id, banned })
      return Promise.resolve(true)
    },
    ...overrides,
  }
  return { handle: createHandler(deps), calls }
}

function post(body: unknown, token?: string, origin = ORIGIN) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Origin: origin }
  if (token) headers.Authorization = `Bearer ${token}`
  return new Request('http://localhost/functions/v1/admin-users', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

const createStaff = {
  action: 'create',
  email: 'Funcionario.Teste@exemplo.test',
  full_name: '  Funcionário   Teste ',
  role: 'funcionario',
  sector_id: SECTOR,
}

Deno.test('sem JWT: 401 e nenhuma operação', async () => {
  const { handle, calls } = setup()
  const res = await handle(post(createStaff))
  assertEquals(res.status, 401)
  assertEquals((await res.json()).error, 'missing_token')
  assertEquals(calls.created.length + calls.rpc.length, 0)
})

Deno.test('JWT inválido/expirado: 401', async () => {
  const { handle, calls } = setup()
  const res = await handle(post(createStaff, 'jwt-forjado'))
  assertEquals(res.status, 401)
  assertEquals((await res.json()).error, 'invalid_token')
  assertEquals(calls.created.length, 0)
})

Deno.test('funcionário: 403 e nenhuma operação', async () => {
  const { handle, calls } = setup()
  const res = await handle(post(createStaff, 'jwt-staff'))
  assertEquals(res.status, 403)
  assertEquals(calls.created.length + calls.rpc.length, 0)
})

Deno.test('gestor inativo: 403 e nenhuma operação', async () => {
  const { handle, calls } = setup()
  const res = await handle(post({ action: 'deactivate', user_id: STAFF }, 'jwt-inactive-manager'))
  assertEquals(res.status, 403)
  assertEquals(calls.rpc.length + calls.banned.length, 0)
})

Deno.test('gestor ativo cria funcionário e recebe a senha temporária uma vez', async () => {
  const { handle, calls } = setup()
  const res = await handle(post(createStaff, 'jwt-manager'))
  assertEquals(res.status, 201)
  const json = await res.json()
  assertEquals(json.temporary_password, 'TempPass2345abcd')
  assertEquals(calls.created, ['funcionario.teste@exemplo.test'])
  assertEquals(calls.rpc[0].fn, 'admin_create_profile')
  assertEquals(calls.rpc[0].args.p_actor, MANAGER)
  assertEquals(calls.rpc[0].args.p_full_name, 'Funcionário Teste')
  assertEquals(res.headers.get('Cache-Control'), 'no-store')
  assertEquals(res.headers.get('Access-Control-Allow-Origin'), ORIGIN)
})

Deno.test('funcionário sem setor é recusado antes de tocar no Auth', async () => {
  const { handle, calls } = setup()
  const res = await handle(post({ ...createStaff, sector_id: null }, 'jwt-manager'))
  assertEquals(res.status, 400)
  assertEquals((await res.json()).error, 'sector_required')
  assertEquals(calls.created.length, 0)
})

Deno.test('falha de provisionamento (setor inativo): conta Auth é removida', async () => {
  const { handle, calls } = setup({
    rpc: () => Promise.resolve({ data: null, error: { message: 'sector_inactive' } }),
  })
  const res = await handle(post(createStaff, 'jwt-manager'))
  assertEquals(res.status, 409)
  const json = await res.json()
  assertEquals(json.error, 'sector_inactive')
  assertFalse('temporary_password' in json)
  assertEquals(calls.deleted, [NEW_USER])
})

Deno.test('falha de provisionamento desconhecida: compensação e mensagem genérica', async () => {
  const { handle, calls } = setup({
    rpc: () => Promise.resolve({ data: null, error: { message: 'connection reset; detalhe interno' } }),
  })
  const res = await handle(post(createStaff, 'jwt-manager'))
  const json = await res.json()
  assertEquals(json.error, 'provisioning_failed')
  assertFalse(JSON.stringify(json).includes('detalhe interno'))
  assertEquals(calls.deleted, [NEW_USER])
})

Deno.test('falha na compensação é reportada como falha parcial', async () => {
  const { handle } = setup({
    rpc: () => Promise.resolve({ data: null, error: { message: 'sector_not_found' } }),
    deleteAuthUser: () => Promise.resolve(false),
  })
  const res = await handle(post(createStaff, 'jwt-manager'))
  assertEquals((await res.json()).error, 'partial_failure')
})

Deno.test('e-mail já existente no Auth: 409 sem chamar o banco', async () => {
  const { handle, calls } = setup({ createAuthUser: () => Promise.resolve({ error: 'email_in_use' }) })
  const res = await handle(post(createStaff, 'jwt-manager'))
  assertEquals(res.status, 409)
  assertEquals(calls.rpc.length, 0)
})

Deno.test('gestor não desativa a própria conta', async () => {
  const { handle, calls } = setup()
  const res = await handle(post({ action: 'deactivate', user_id: MANAGER }, 'jwt-manager'))
  assertEquals((await res.json()).error, 'cannot_deactivate_self')
  assertEquals(calls.rpc.length + calls.banned.length, 0)
})

Deno.test('desativação: perfil inativo primeiro, banimento depois', async () => {
  const { handle, calls } = setup()
  const res = await handle(post({ action: 'deactivate', user_id: STAFF }, 'jwt-manager'))
  assertEquals(res.status, 200)
  assertEquals(calls.rpc[0].fn, 'admin_set_active')
  assertEquals(calls.rpc[0].args.p_active, false)
  assertEquals(calls.banned, [{ id: STAFF, banned: true }])
})

Deno.test('desativação: falha no banimento reverte o perfil', async () => {
  const { handle, calls } = setup({ setBanned: () => Promise.resolve(false) })
  const res = await handle(post({ action: 'deactivate', user_id: STAFF }, 'jwt-manager'))
  assertEquals((await res.json()).error, 'provisioning_failed')
  assertEquals(calls.rpc.map((c) => c.args.p_active), [false, true])
})

Deno.test('último gestor ativo: erro de regra do banco é traduzido', async () => {
  const { handle } = setup({
    rpc: () => Promise.resolve({ data: null, error: { message: 'last_active_manager' } }),
  })
  const res = await handle(post({ action: 'deactivate', user_id: INACTIVE_MANAGER }, 'jwt-manager'))
  assertEquals(res.status, 409)
  assertEquals((await res.json()).error, 'last_active_manager')
})

Deno.test('reativação: falha no banco bane de novo', async () => {
  const { handle, calls } = setup({
    rpc: () => Promise.resolve({ data: null, error: { message: 'sector_inactive' } }),
  })
  const res = await handle(post({ action: 'reactivate', user_id: STAFF }, 'jwt-manager'))
  assertEquals((await res.json()).error, 'sector_inactive')
  assertEquals(calls.banned, [{ id: STAFF, banned: false }, { id: STAFF, banned: true }])
})

Deno.test('nova senha temporária: marca troca obrigatória antes de alterar o Auth', async () => {
  const { handle, calls } = setup()
  const res = await handle(post({ action: 'reset_password', user_id: STAFF }, 'jwt-manager'))
  assertEquals(res.status, 200)
  assertEquals((await res.json()).temporary_password, 'TempPass2345abcd')
  assertEquals(calls.rpc[0].fn, 'admin_begin_password_reset')
  assertEquals(calls.passwords, [STAFF])
})

Deno.test('nova senha temporária: falha no Auth remove o marcador', async () => {
  const { handle, calls } = setup({ setPassword: () => Promise.resolve(false) })
  const res = await handle(post({ action: 'reset_password', user_id: STAFF }, 'jwt-manager'))
  assertEquals((await res.json()).error, 'provisioning_failed')
  assertEquals(calls.rpc.map((c) => c.fn), ['admin_begin_password_reset', 'admin_abort_password_reset'])
})

Deno.test('ação desconhecida e corpo inválido: 400', async () => {
  const { handle } = setup()
  assertEquals((await handle(post({ action: 'drop' }, 'jwt-manager'))).status, 400)
  assertEquals((await handle(post([1, 2], 'jwt-manager'))).status, 400)
})

Deno.test('CORS: origem não permitida não recebe Allow-Origin; GET é 405', async () => {
  const { handle } = setup()
  const res = await handle(post(createStaff, undefined, 'https://outro.exemplo'))
  assertEquals(res.headers.get('Access-Control-Allow-Origin'), null)
  const get = await handle(new Request('http://localhost/', { method: 'GET' }))
  assertEquals(get.status, 405)
})

Deno.test('ruleKey não repassa mensagens desconhecidas', () => {
  assertEquals(ruleKey('ERROR: sector_inactive'), 'sector_inactive')
  assertEquals(ruleKey('qualquer outra coisa'), 'internal_error')
})

Deno.test('senha temporária: 16 caracteres, letra e dígito, sem repetição trivial', () => {
  const seen = new Set<string>()
  for (let i = 0; i < 200; i++) {
    const pwd = generateTemporaryPassword()
    assertEquals(pwd.length, 16)
    assert(/[A-Za-z]/.test(pwd) && /\d/.test(pwd))
    seen.add(pwd)
  }
  assertEquals(seen.size, 200)
})
