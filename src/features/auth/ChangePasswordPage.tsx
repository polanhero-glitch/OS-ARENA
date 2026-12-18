import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { SubmitButton } from '../../components/ui'
import { AuthScreen } from './AuthScreen'

const MIN_LENGTH = 10

function validate(password: string, confirm: string) {
  if (password.length < MIN_LENGTH) return `A senha precisa ter pelo menos ${MIN_LENGTH} caracteres.`
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return 'Use letras e números na senha.'
  if (password !== confirm) return 'As senhas não conferem.'
  return null
}

export default function ChangePasswordPage() {
  const { state, changePassword, signOut } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (state.status !== 'ready') return <Navigate to="/" replace />
  const forced = state.profile.mustChangePassword

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const invalid = validate(password, confirm)
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    setError(null)
    const message = await changePassword(password)
    setBusy(false)
    if (message) {
      setError(message)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <AuthScreen>
      <div>
        <h2 className="page-title">{forced ? 'Crie sua senha' : 'Trocar senha'}</h2>
        {forced ? (
          <p className="muted">Você entrou com uma senha temporária. Defina uma senha própria para continuar.</p>
        ) : null}
      </div>
      <form className="form" onSubmit={submit} noValidate>
        <input type="email" autoComplete="username" value={state.profile.email} readOnly hidden />
        <div className="field">
          <label className="label" htmlFor="nova-senha">
            Nova senha
          </label>
          <input
            id="nova-senha"
            className="input"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="regra-senha"
          />
          <p id="regra-senha" className="hint">
            Pelo menos {MIN_LENGTH} caracteres, com letras e números.
          </p>
        </div>
        <div className="field">
          <label className="label" htmlFor="confirmar-senha">
            Confirme a nova senha
          </label>
          <input
            id="confirmar-senha"
            className="input"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <SubmitButton busy={busy} busyLabel="Salvando…">
          Salvar nova senha
        </SubmitButton>
        {forced ? (
          <button type="button" className="btn btn--ghost" onClick={() => signOut()}>
            Sair
          </button>
        ) : (
          <button type="button" className="btn btn--ghost" onClick={() => navigate(-1)}>
            Cancelar
          </button>
        )}
      </form>
    </AuthScreen>
  )
}
