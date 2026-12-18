// Lógica da Edge Function admin-users, independente do runtime para ser testável.
// Nunca registra senhas, tokens ou chaves. A senha temporária só aparece na resposta
// ao gestor autorizado, uma única vez.

export type Role = 'gestor' | 'funcionario'

export interface RpcResult {
  data: unknown
  error: { message: string } | null
}

export interface AdminDeps {
  /** Valida o JWT no Auth e devolve o id do usuário, ou null se inválido/expirado. */
  getUserIdFromJwt(jwt: string): Promise<string | null>
  /** Consulta no banco se o usuário é gestor ativo e liberado (senha já trocada). */
  isActiveManager(userId: string): Promise<boolean>
  rpc(fn: string, args: Record<string, unknown>): Promise<RpcResult>
  createAuthUser(email: string, password: string): Promise<{ id: string } | { error: 'email_in_use' | 'auth_error' }>
  deleteAuthUser(userId: string): Promise<boolean>
  setPassword(userId: string, password: string): Promise<boolean>
  setBanned(userId: string, banned: boolean): Promise<boolean>
  generatePassword(): string
  allowedOrigins: string[]
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const MESSAGES: Record<string, string> = {
  method_not_allowed: 'Método não permitido.',
  missing_token: 'Sessão ausente. Entre novamente.',
  invalid_token: 'Sessão inválida ou expirada. Entre novamente.',
  forbidden: 'Apenas gestores ativos podem fazer esta operação.',
  invalid_request: 'Dados inválidos.',
  email_in_use: 'Já existe uma conta com este e-mail.',
  sector_required: 'Funcionário precisa de um setor.',
  sector_not_found: 'Setor não encontrado.',
  sector_inactive: 'O setor está inativo.',
  profile_not_found: 'Usuário não encontrado.',
  profile_already_exists: 'Este usuário já possui perfil.',
  cannot_change_own_role: 'Você não pode alterar o próprio papel.',
  cannot_deactivate_self: 'Você não pode desativar a própria conta.',
  cannot_reset_own_password: 'Use a troca de senha da sua conta.',
  last_active_manager: 'É preciso manter pelo menos um gestor ativo.',
  actor_not_active_manager: 'Apenas gestores ativos podem fazer esta operação.',
  provisioning_failed: 'Não foi possível concluir a operação. Nada foi alterado.',
  partial_failure: 'A operação não foi concluída. Tente novamente.',
  internal_error: 'Erro interno. Tente novamente.',
}

const STATUS: Record<string, number> = {
  method_not_allowed: 405,
  missing_token: 401,
  invalid_token: 401,
  forbidden: 403,
  actor_not_active_manager: 403,
  invalid_request: 400,
  sector_required: 400,
  sector_not_found: 409,
  sector_inactive: 409,
  email_in_use: 409,
  profile_not_found: 404,
  profile_already_exists: 409,
  cannot_change_own_role: 409,
  cannot_deactivate_self: 409,
  cannot_reset_own_password: 409,
  last_active_manager: 409,
}

const RULE_KEYS = Object.keys(MESSAGES)

/** Converte erro do banco em chave conhecida, sem repassar detalhes internos. */
export function ruleKey(message: string | undefined): string {
  if (!message) return 'internal_error'
  return RULE_KEYS.find((key) => message.includes(key)) ?? 'internal_error'
}

function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> {
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  }
  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'authorization, x-client-info, apikey, content-type'
    headers['Access-Control-Max-Age'] = '600'
  }
  return headers
}

type Body = Record<string, unknown>

interface ProfileInput {
  fullName: string
  role: Role
  sectorId: string | null
}

function readProfileInput(body: Body): ProfileInput | string {
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim().replace(/\s+/g, ' ') : ''
  const role = body.role
  const sectorId = body.sector_id ?? null

  if (fullName.length < 2 || fullName.length > 80) return 'invalid_request'
  if (role !== 'gestor' && role !== 'funcionario') return 'invalid_request'
  if (sectorId !== null && (typeof sectorId !== 'string' || !UUID_RE.test(sectorId))) return 'invalid_request'
  if (role === 'funcionario' && sectorId === null) return 'sector_required'
  return { fullName, role, sectorId }
}

function readUserId(body: Body): string | null {
  return typeof body.user_id === 'string' && UUID_RE.test(body.user_id) ? body.user_id : null
}

export function createHandler(deps: AdminDeps) {
  return async function handle(req: Request): Promise<Response> {
    const cors = corsHeaders(req.headers.get('Origin'), deps.allowedOrigins)

    const reply = (status: number, payload: Record<string, unknown>) =>
      new Response(JSON.stringify(payload), {
        status,
        headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
      })

    const fail = (key: string) =>
      reply(STATUS[key] ?? 500, { ok: false, error: key, message: MESSAGES[key] ?? MESSAGES.internal_error })

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (req.method !== 'POST') return fail('method_not_allowed')

    // 1. JWT válido no Auth.
    const auth = req.headers.get('Authorization') ?? ''
    const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
    if (!jwt) return fail('missing_token')

    let actor: string | null
    try {
      actor = await deps.getUserIdFromJwt(jwt)
    } catch {
      return fail('internal_error')
    }
    if (!actor) return fail('invalid_token')

    // 2. Gestor ativo confirmado no banco antes de qualquer operação.
    try {
      if (!(await deps.isActiveManager(actor))) return fail('forbidden')
    } catch {
      return fail('internal_error')
    }

    let body: Body
    try {
      const parsed = await req.json()
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fail('invalid_request')
      body = parsed as Body
    } catch {
      return fail('invalid_request')
    }

    const rpc = async (
      fn: string,
      args: Record<string, unknown>,
    ): Promise<{ error: string } | { data: unknown }> => {
      const result = await deps.rpc(fn, args)
      return result.error ? { error: ruleKey(result.error.message) } : { data: result.data }
    }

    switch (body.action) {
      case 'create': {
        const input = readProfileInput(body)
        if (typeof input === 'string') return fail(input)
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
        if (!EMAIL_RE.test(email) || email.length > 254) return fail('invalid_request')

        const password = deps.generatePassword()
        const created = await deps.createAuthUser(email, password)
        if ('error' in created) return fail(created.error === 'email_in_use' ? 'email_in_use' : 'provisioning_failed')

        const result = await rpc('admin_create_profile', {
          p_actor: actor,
          p_user_id: created.id,
          p_full_name: input.fullName,
          p_role: input.role,
          p_sector_id: input.sectorId,
        })
        if ('error' in result) {
          // Compensação: não deixar conta Auth sem perfil.
          const removed = await deps.deleteAuthUser(created.id)
          if (!removed) return fail('partial_failure')
          return fail(result.error === 'internal_error' ? 'provisioning_failed' : result.error)
        }
        return reply(201, { ok: true, profile: result.data, temporary_password: password })
      }

      case 'update': {
        const userId = readUserId(body)
        const input = readProfileInput(body)
        if (!userId) return fail('invalid_request')
        if (typeof input === 'string') return fail(input)
        const result = await rpc('admin_update_profile', {
          p_actor: actor,
          p_user_id: userId,
          p_full_name: input.fullName,
          p_role: input.role,
          p_sector_id: input.sectorId,
        })
        if ('error' in result) return fail(result.error)
        return reply(200, { ok: true, profile: result.data })
      }

      case 'deactivate': {
        const userId = readUserId(body)
        if (!userId) return fail('invalid_request')
        if (userId === actor) return fail('cannot_deactivate_self')
        // RLS bloqueia na hora; o banimento no Auth é medida adicional.
        const result = await rpc('admin_set_active', { p_actor: actor, p_user_id: userId, p_active: false })
        if ('error' in result) return fail(result.error)
        if (!(await deps.setBanned(userId, true))) {
          const undo = await rpc('admin_set_active', { p_actor: actor, p_user_id: userId, p_active: true })
          return fail('error' in undo ? 'partial_failure' : 'provisioning_failed')
        }
        return reply(200, { ok: true, profile: result.data })
      }

      case 'reactivate': {
        const userId = readUserId(body)
        if (!userId) return fail('invalid_request')
        if (!(await deps.setBanned(userId, false))) return fail('provisioning_failed')
        const result = await rpc('admin_set_active', { p_actor: actor, p_user_id: userId, p_active: true })
        if ('error' in result) {
          const reBanned = await deps.setBanned(userId, true)
          return fail(reBanned ? result.error : 'partial_failure')
        }
        return reply(200, { ok: true, profile: result.data })
      }

      case 'reset_password': {
        const userId = readUserId(body)
        if (!userId) return fail('invalid_request')
        if (userId === actor) return fail('cannot_reset_own_password')
        const begin = await rpc('admin_begin_password_reset', { p_actor: actor, p_user_id: userId })
        if ('error' in begin) return fail(begin.error)
        const password = deps.generatePassword()
        if (!(await deps.setPassword(userId, password))) {
          await rpc('admin_abort_password_reset', { p_actor: actor, p_user_id: userId })
          return fail('provisioning_failed')
        }
        return reply(200, { ok: true, temporary_password: password })
      }

      default:
        return fail('invalid_request')
    }
  }
}

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'

/** Senha temporária de 16 caracteres (~92 bits), com ao menos uma letra e um dígito. */
export function generateTemporaryPassword(length = 16): string {
  const max = 256 - (256 % PASSWORD_ALPHABET.length)
  for (;;) {
    let out = ''
    while (out.length < length) {
      const bytes = crypto.getRandomValues(new Uint8Array(length * 2))
      for (const b of bytes) {
        if (b < max && out.length < length) out += PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]
      }
    }
    if (/[A-Za-z]/.test(out) && /\d/.test(out)) return out
  }
}
