// Autenticação real (Supabase Auth) e perfil confiável lido do banco.
// Papel, setor, atividade e troca obrigatória de senha vêm de public.profiles (protegida por RLS),
// nunca de user_metadata. Esconder telas aqui é só conveniência: a autorização real está no banco.
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Role } from '../types/domain'

export interface Profile {
  id: string
  email: string
  name: string
  role: Role
  sectorId: string | null
  sectorName: string | null
  active: boolean
  mustChangePassword: boolean
}

export type BlockReason = 'no_profile' | 'inactive' | 'no_sector'

export type AuthState =
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'signed_out'; notice?: string }
  | { status: 'blocked'; reason: BlockReason }
  | { status: 'error'; message: string }
  | { status: 'ready'; profile: Profile }

interface ProfileRow {
  id: string
  full_name: string
  role: Role
  sector_id: string | null
  active: boolean
  must_change_password: boolean
  sectors: { name: string } | null
}

const OFFLINE_ERROR = 'Sem conexão com a internet. Conecte-se e tente novamente.'
const CONNECTION_ERROR = 'Não foi possível falar com o servidor. Verifique a conexão e tente novamente.'

type ProfileResult = { kind: 'ok'; profile: Profile } | { kind: 'blocked'; reason: BlockReason } | { kind: 'error' }

async function fetchProfile(session: Session): Promise<ProfileResult> {
  if (!supabase) return { kind: 'error' }
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, sector_id, active, must_change_password, sectors(name)')
    .eq('id', session.user.id)
    .maybeSingle<ProfileRow>()
  if (error) return { kind: 'error' }
  // RLS não devolve linha para perfil inexistente OU inativo: ambos ficam bloqueados.
  if (!data) return { kind: 'blocked', reason: 'no_profile' }
  if (!data.active) return { kind: 'blocked', reason: 'inactive' }
  if (data.role === 'funcionario' && !data.sector_id) return { kind: 'blocked', reason: 'no_sector' }
  return {
    kind: 'ok',
    profile: {
      id: data.id,
      email: session.user.email ?? '',
      name: data.full_name,
      role: data.role,
      sectorId: data.sector_id,
      sectorName: data.sectors?.name ?? null,
      active: data.active,
      mustChangePassword: data.must_change_password,
    },
  }
}

export function useAuthState() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [state, setState] = useState<AuthState>(supabase ? { status: 'loading' } : { status: 'unconfigured' })
  const [reloadKey, setReloadKey] = useState(0)
  const [notice, setNotice] = useState<string | undefined>()
  const sessionRef = useRef<Session | null>(null)
  const signingOut = useRef(false)

  // Sessão: restauração inicial + mudanças (login, logout, refresh, expiração).
  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return
        sessionRef.current = data.session
        setSession(data.session)
      })
      .catch(() => alive && setState({ status: 'error', message: CONNECTION_ERROR }))
    // Callback síncrono e leve: a consulta ao banco acontece no efeito abaixo, fora do callback.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Saída que o usuário não pediu (refresh falhou, sessão revogada): avisa na tela de login.
      if (event === 'SIGNED_OUT' && !signingOut.current && sessionRef.current) setNotice('Sua sessão terminou. Entre novamente.')
      sessionRef.current = next
      setSession(next)
    })
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])

  // Perfil confiável do banco sempre que o usuário da sessão muda (ou em recarga explícita).
  // Chave estável: renovação de token troca o objeto de sessão, mas não o usuário.
  const userKey = session === undefined ? undefined : (session?.user.id ?? null)
  useEffect(() => {
    if (!supabase || userKey === undefined) return
    const current = sessionRef.current
    if (!userKey || !current) {
      setState({ status: 'signed_out' })
      return
    }
    let alive = true
    setState({ status: 'loading' })
    fetchProfile(current).then((result) => {
      if (!alive) return
      if (result.kind === 'ok') setState({ status: 'ready', profile: result.profile })
      else if (result.kind === 'blocked') setState({ status: 'blocked', reason: result.reason })
      else setState({ status: 'error', message: CONNECTION_ERROR })
    })
    return () => {
      alive = false
    }
  }, [userKey, reloadKey])

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (!supabase) return 'Supabase não configurado.'
    setNotice(undefined)
    if (!navigator.onLine) return OFFLINE_ERROR
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (!error) return null
      if (error.code === 'invalid_credentials' || error.status === 400) return 'E-mail ou senha incorretos.'
      if (error.status === 429) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'
      return CONNECTION_ERROR
    } catch {
      return CONNECTION_ERROR
    }
  }, [])

  const signOut = useCallback(async (message?: string) => {
    if (!supabase) return
    setNotice(message)
    signingOut.current = true
    try {
      await supabase.auth.signOut({ scope: 'local' })
    } catch {
      // mesmo sem rede a sessão local é descartada
    } finally {
      signingOut.current = false
    }
    sessionRef.current = null
    setSession(null)
  }, [])

  /** Troca a senha no Auth e confirma no banco que a obrigação de troca foi baixada. */
  const changePassword = useCallback(async (password: string): Promise<string | null> => {
    const session = sessionRef.current
    if (!supabase || !session) return 'Sessão encerrada. Entre novamente.'
    if (!navigator.onLine) return OFFLINE_ERROR
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        if (error.code === 'same_password') return 'A nova senha precisa ser diferente da atual.'
        if (error.code === 'weak_password') return 'Senha fraca: use pelo menos 10 caracteres, com letras e números.'
        if (error.status === 401 || error.code === 'session_not_found') return 'Sessão expirada. Entre novamente.'
        return CONNECTION_ERROR
      }
      const result = await fetchProfile(session)
      if (result.kind !== 'ok') return CONNECTION_ERROR
      if (result.profile.mustChangePassword) return 'A senha foi alterada, mas o servidor ainda não confirmou. Tente de novo.'
      setState({ status: 'ready', profile: result.profile })
      return null
    } catch {
      return CONNECTION_ERROR
    }
  }, [])

  const retry = useCallback(() => setReloadKey((k) => k + 1), [])

  const visible = useMemo<AuthState>(
    () => (state.status === 'signed_out' && notice ? { status: 'signed_out', notice } : state),
    [state, notice],
  )
  return useMemo(() => ({ state: visible, signIn, signOut, changePassword, retry }), [visible, signIn, signOut, changePassword, retry])
}

type AuthContextValue = ReturnType<typeof useAuthState>

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = use(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}

/** Perfil do usuário autenticado; só use dentro da área interna (AuthGate garante status "ready"). */
export function useProfile() {
  const { state } = useAuth()
  if (state.status !== 'ready') throw new Error('Perfil indisponível fora da área autenticada')
  return state.profile
}
