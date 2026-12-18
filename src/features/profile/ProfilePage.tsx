import { Link } from 'react-router'
import { useProfile } from '../../app/auth'
import { Avatar, EmptyState, PageHeader } from '../../components/ui'

/**
 * Histórico individual: OS em que a pessoa participou da execução.
 * A participação só passa a existir com a execução das OS (Etapa 5); até lá, a seção fica vazia,
 * sem dados fictícios misturados aos reais.
 */
export function IndividualHistory(_props: { person: { id: string; name: string } }) {
  return (
    <section className="detail__col" aria-labelledby="history-title">
      <h2 id="history-title" className="section-title">
        Histórico individual
      </h2>
      <EmptyState icon="clock" title="Histórico ainda indisponível">
        O histórico individual será montado a partir da execução das OS (iniciar, pausar, retomar e concluir), prevista para a
        próxima etapa.
      </EmptyState>
    </section>
  )
}

export default function ProfilePage() {
  const user = useProfile()

  return (
    <div className="page">
      <PageHeader title="Meu perfil" />
      <section className="panel" aria-label="Dados do usuário">
        <div className="person" style={{ background: 'none', padding: 0 }}>
          <Avatar name={user.name} large />
          <div className="row__main">
            <strong>{user.name}</strong>
            <span className="muted">
              {user.role === 'gestor' ? 'Gestor' : 'Funcionário'}
              {user.sectorName ? ` · ${user.sectorName}` : ''}
            </span>
            <span className="muted">{user.email}</span>
          </div>
        </div>
      </section>
      <section className="panel" aria-labelledby="senha-title">
        <h2 id="senha-title" className="panel__title">
          Senha
        </h2>
        <div className="btn-row">
          <Link className="btn btn--secondary" to="/trocar-senha">
            Trocar minha senha
          </Link>
        </div>
      </section>
      <IndividualHistory person={user} />
    </div>
  )
}
