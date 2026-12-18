import { Link, Navigate, useNavigate } from 'react-router'
import { useDemo } from '../../app/demo-store'
import { useLookup } from '../../app/use-lookup'
import { Avatar } from '../../components/ui'

export default function LoginPage() {
  const { state, currentUser, actions } = useDemo()
  const lookup = useLookup()
  const navigate = useNavigate()

  if (currentUser) return <Navigate to="/" replace />

  const enter = (id: string) => {
    actions.login(id)
    navigate('/', { replace: true })
  }
  const managers = state.users.filter((u) => u.role === 'gestor' && u.active)
  const staff = state.users.filter((u) => u.role === 'funcionario' && u.active)

  return (
    <main className="login">
      <div className="login__card">
        <div className="brand">
          <img src="/favicon.svg" alt="" width={48} height={48} />
          <div>
            <h1 className="brand__name">OS ARENA</h1>
            <p className="brand__tag">Ordens de serviço da manutenção</p>
          </div>
        </div>

        <p className="banner banner--warn">
          Protótipo de demonstração. Não há login real: escolha um perfil fictício para navegar.
        </p>

        <form className="form" onSubmit={(event) => event.preventDefault()} aria-describedby="login-off">
          <div className="field">
            <label className="label" htmlFor="email">
              E-mail
            </label>
            <input id="email" className="input" type="email" autoComplete="off" spellCheck={false} disabled placeholder="seu.nome@empresa…" />
          </div>
          <div className="field">
            <label className="label" htmlFor="senha">
              Senha
            </label>
            <input id="senha" className="input" type="password" autoComplete="off" disabled />
          </div>
          <p id="login-off" className="hint">
            O login com e-mail e senha chega na Etapa 3. <Link to="/esqueci-senha">Esqueci minha senha</Link>
          </p>
        </form>

        <section className="demo-users" aria-labelledby="g-title">
          <h2 id="g-title" className="divider-label">
            Entrar como gestor
          </h2>
          {managers.map((u) => (
            <button key={u.id} type="button" className="demo-user" onClick={() => enter(u.id)}>
              <Avatar name={u.name} />
              <span>
                <strong>{u.name}</strong>
                <small>Abre e distribui OS</small>
              </span>
            </button>
          ))}
        </section>

        <section className="demo-users" aria-labelledby="f-title">
          <h2 id="f-title" className="divider-label">
            Entrar como funcionário
          </h2>
          {staff.map((u) => (
            <button key={u.id} type="button" className="demo-user" onClick={() => enter(u.id)}>
              <Avatar name={u.name} />
              <span>
                <strong>{u.name}</strong>
                <small>Setor {lookup.sector(u.sectorId)}</small>
              </span>
            </button>
          ))}
        </section>
      </div>
    </main>
  )
}
