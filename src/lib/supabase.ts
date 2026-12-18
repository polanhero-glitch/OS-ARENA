// Cliente Supabase do navegador. Usa somente a URL e a chave PUBLICÁVEL (segura no frontend).
// Chaves secretas/service_role nunca entram aqui: ficam só no ambiente da Edge Function.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabaseConfigured = Boolean(url && publishableKey)

export const supabase: SupabaseClient<Database> | null = supabaseConfigured
  ? createClient<Database>(url!, publishableKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null
