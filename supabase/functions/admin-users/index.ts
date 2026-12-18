// Edge Function admin-users — operações administrativas mínimas (Etapa 3).
// A chave secreta existe somente no ambiente da função; nunca é retornada nem registrada.
import '@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from '@supabase/supabase-js'
import { createHandler, generateTemporaryPassword } from './handler.ts'

const url = Deno.env.get('SUPABASE_URL')
const secretKey = Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

if (!url || !secretKey) {
  throw new Error('admin-users: variáveis de ambiente do Supabase ausentes.')
}

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

const allowedOrigins = (Deno.env.get('ADMIN_USERS_ALLOWED_ORIGINS') ?? 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

// Banimento longo (~100 anos); 'none' remove.
const BAN_FOREVER = '876000h'

const handler = createHandler({
  allowedOrigins,
  generatePassword: () => generateTemporaryPassword(),

  async getUserIdFromJwt(jwt) {
    const { data, error } = await admin.auth.getUser(jwt)
    return error || !data.user ? null : data.user.id
  },

  async isActiveManager(userId) {
    const { data, error } = await admin
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .eq('role', 'gestor')
      .eq('active', true)
      .eq('must_change_password', false)
      .maybeSingle()
    if (error) throw new Error('profile_lookup_failed')
    return data !== null
  },

  async rpc(fn, args) {
    const { data, error } = await admin.rpc(fn, args)
    return { data, error: error ? { message: error.message } : null }
  },

  async createAuthUser(email, password) {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
    if (error || !data.user) {
      return { error: error?.code === 'email_exists' || error?.status === 422 ? 'email_in_use' : 'auth_error' }
    }
    return { id: data.user.id }
  },

  async deleteAuthUser(userId) {
    const { error } = await admin.auth.admin.deleteUser(userId)
    return !error
  },

  async setPassword(userId, password) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password })
    return !error
  },

  async setBanned(userId, banned) {
    const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: banned ? BAN_FOREVER : 'none' })
    return !error
  },
})

Deno.serve(handler)
