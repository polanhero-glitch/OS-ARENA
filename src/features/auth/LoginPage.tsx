import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { SubmitButton } from '../../components/ui'
import { AuthScreen } from './AuthScreen'

export default function LoginPage() {
  const { state, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Com sessão ativa, o AuthGate decide entre área interna, troca de senha ou bloqueio.
  if (state.status !== 'signed_out' && state.status !== 'unconfigured') return <Navigate to="/" replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Informe e-mail e senha.')
      return
    }
    setBusy(true)
    setError(null)
    const message = await signIn(email, password)
    setBusy(false)
    if (message) setError(message)
  }

  return (
    <AuthScreen>
      {state.status === 'unconfigured' ? <SetupNotice /> : null}
      {state.status === 'signed_out' && state.notice ? (
        <p className="banner banner--warn" role="status">
          {state.notice}
        </p>
      ) : null}
      <form className="form" onSubmit={submit} noValidate>
        <div className="field">
          <label className="label" htmlFor="email">
            E-mail
          </label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="username"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={state.status === 'unconfigured'}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="senha">
            Senha
          </label>
          <input
            id="senha"
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={state.status === 'unconfigured'}
          />
        </div>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <SubmitButton busy={busy} busyLabel="Entrando…" disabled={state.status === 'unconfigured'}>
          Entrar
        </SubmitButton>
        <p className="hint">
          <Link to="/esqueci-senha">Esqueci minha senha</Link>
        </p>
      </form>
    </AuthScreen>
  )
}

/** Orientação de desenvolvimento quando as variáveis do Supabase local não existem. */
function SetupNotice() {
  return (
    <div className="banner banner--warn" role="status" style={{ display: 'block' }}>
      <p>Supabase não configurado neste ambiente.</p>
      <p style={{ fontWeight: 400, marginTop: 6 }}>
        Copie <code>.env.example</code> para <code>.env.local</code>, preencha <code>VITE_SUPABASE_URL</code> e{' '}
        <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> com a saída de <code>npx supabase status</code> e reinicie o
        servidor. Veja <code>docs/18-auth-local.md</code>.
      </p>
    </div>
  )
}
