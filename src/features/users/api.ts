// Gestão de usuários (PT-06). A leitura vem de `profiles` com a sessão do gestor (RLS decide o que é
// visível). Criação, edição, desativação, reativação e senha temporária passam pela Edge Function
// `admin-users`, que confere no servidor se quem chama é gestor ativo. Nada aqui é segurança.
import { FunctionsHttpError } from '@supabase/supabase-js'
import type { Role } from '../../types/domain'
import { ApiError, db, runList } from '../work-orders/api'

export interface ManagedUser {
  id: string
  name: string
  role: Role
  sectorId: string | null
  active: boolean
  mustChangePassword: boolean
}

interface ProfileRow {
  id: string
  full_name: string
  role: Role
  sector_id: string | null
  active: boolean
  must_change_password: boolean
}

const toUser = (r: ProfileRow): ManagedUser => ({
  id: r.id,
  name: r.full_name,
  role: r.role,
  sectorId: r.sector_id,
  active: r.active,
  mustChangePassword: r.must_change_password,
})

const COLUMNS = 'id, full_name, role, sector_id, active, must_change_password'

export async function fetchUsers(): Promise<ManagedUser[]> {
  const rows = await runList(() => db().from('profiles').select(COLUMNS).order('full_name'))
  return (rows as ProfileRow[]).map(toUser)
}

export async function fetchUser(id: string): Promise<ManagedUser | null> {
  const rows = await runList(() => db().from('profiles').select(COLUMNS).eq('id', id).limit(1))
  const row = (rows as ProfileRow[])[0]
  return row ? toUser(row) : null
}

/** Erro devolvido pela Edge Function: `code` é a chave estável, a mensagem já vem em português. */
export class AdminUsersError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

const FALLBACK = 'Não foi possível concluir a ação. Tente novamente.'

export function adminErrorMessage(err: unknown) {
  if (err instanceof AdminUsersError || err instanceof ApiError) return err.message
  return FALLBACK
}

interface AdminResponse {
  ok: boolean
  profile?: ProfileRow
  temporary_password?: string
}

async function callAdmin(body: Record<string, unknown>): Promise<AdminResponse> {
  const client = db()
  let result: Awaited<ReturnType<typeof client.functions.invoke<AdminResponse>>>
  try {
    result = await client.functions.invoke<AdminResponse>('admin-users', { body })
  } catch {
    throw new ApiError('network')
  }
  const { data, error } = result
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = (await (error.context as Response).json().catch(() => null)) as {
        error?: string
        message?: string
      } | null
      throw new AdminUsersError(payload?.error ?? 'unknown', payload?.message ?? FALLBACK)
    }
    throw new ApiError('network')
  }
  if (!data?.ok) throw new AdminUsersError('unknown', FALLBACK)
  return data
}

export interface CreatedUser {
  user: ManagedUser
  email: string
  temporaryPassword: string
}

export async function createUser(input: { email: string; name: string; role: Role; sectorId: string | null }): Promise<CreatedUser> {
  const data = await callAdmin({
    action: 'create',
    email: input.email.trim().toLowerCase(),
    full_name: input.name.trim(),
    role: input.role,
    sector_id: input.sectorId,
  })
  if (!data.profile || !data.temporary_password) throw new AdminUsersError('unknown', FALLBACK)
  return { user: toUser(data.profile), email: input.email.trim().toLowerCase(), temporaryPassword: data.temporary_password }
}

export async function updateUser(id: string, input: { name: string; role: Role; sectorId: string | null }) {
  const data = await callAdmin({ action: 'update', user_id: id, full_name: input.name.trim(), role: input.role, sector_id: input.sectorId })
  return data.profile ? toUser(data.profile) : null
}

export const deactivateUser = (id: string) => callAdmin({ action: 'deactivate', user_id: id })
export const reactivateUser = (id: string) => callAdmin({ action: 'reactivate', user_id: id })

export async function resetUserPassword(id: string): Promise<string> {
  const data = await callAdmin({ action: 'reset_password', user_id: id })
  if (!data.temporary_password) throw new AdminUsersError('unknown', FALLBACK)
  return data.temporary_password
}
