import { Link } from 'react-router'

export default function ForgotPasswordPage() {
  return (
    <main className="login">
      <div className="login__card">
        <h1 className="page-title">Esqueceu a senha?</h1>
        <p>
          Peça a um gestor para definir uma nova senha temporária para você. No primeiro acesso com ela, o app pedirá que
          você crie uma senha própria.
        </p>
        <p className="hint">O OS ARENA não envia e-mails de recuperação nesta versão.</p>
        <Link className="btn btn--secondary" to="/login">
          Voltar para o login
        </Link>
      </div>
    </main>
  )
}
