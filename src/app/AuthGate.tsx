import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth, type BlockReason } from './auth'
import { AuthScreen } from '../features/auth/AuthScreen'
import { Skeleton } from '../components/ui'

const BLOCK_MESSAGE: Record<BlockReason, string> = {
  // Mensagem única para não revelar se a conta existe, está inativa ou incompleta.
  no_profile: 'Seu acesso ao OS ARENA não está liberado. Fale com um gestor.',
  inactive: 'Seu acesso ao OS ARENA não está liberado. Fale com um gestor.',
  no_sector: 'Seu acesso ao OS ARENA não está liberado. Fale com um gestor.',
}

/**
 * Libera a área interna só com sessão real e perfil ativo vindo do banco.
 * Com troca de senha pendente, a única tela acessível é /trocar-senha.
 */
export function AuthGate({ children, allowPasswordChange = false }: { children: ReactNode; allowPasswordChange?: boolean }) {
  const { state, signOut, retry } = useAuth()
  const location = useLocation()

  switch (state.status) {
    case 'unconfigured':
    case 'signed_out':
      return <Navigate to="/login" replace />
    case 'loading':
      return (
        <AuthScreen>
          <p role="status" className="muted">
            Carregando sua sessão…
          </p>
          <Skeleton height={44} count={2} />
        </AuthScreen>
      )
    case 'error':
      return (
        <AuthScreen>
          <p className="form-error" role="alert">
            {state.message}
          </p>
          <div className="btn-row">
            <button type="button" className="btn btn--primary" onClick={retry}>
              Tentar de novo
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => signOut()}>
              Sair
            </button>
          </div>
        </AuthScreen>
      )
    case 'blocked':
      return (
        <AuthScreen>
          <p className="banner banner--warn" role="alert">
            {BLOCK_MESSAGE[state.reason]}
          </p>
          <button type="button" className="btn btn--secondary" onClick={() => signOut()}>
            Sair
          </button>
        </AuthScreen>
      )
    case 'ready':
      if (state.profile.mustChangePassword && !allowPasswordChange) return <Navigate to="/trocar-senha" replace state={{ from: location.pathname }} />
      return children
  }
}
