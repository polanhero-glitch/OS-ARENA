import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth, useProfile } from '../../app/auth'
import { Icon } from '../../components/Icon'
import { formatDateTime } from '../../lib/format'
import { Avatar, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from '../../components/ui'
import { fetchIndividualHistory, fetchPeople, useResource } from '../work-orders/api'

/**
 * Histórico individual: OS em que a pessoa participou da execução (automática ou manualmente).
 * O banco decide o que aparece: funcionário só vê o próprio histórico; gestor pode consultar qualquer pessoa.
 * Uma OS que mudou de setor continua listada, mas só abre se a pessoa ainda tiver acesso a ela.
 */
export function IndividualHistory({ person, manager }: { person: { id: string; name: string }; manager: boolean }) {
  const [userId, setUserId] = useState(person.id)
  const people = useResource(`people:${manager}`, () => (manager ? fetchPeople() : Promise.resolve([])))
  const history = useResource(`history:${userId}`, () => fetchIndividualHistory(userId))
  const rows = history.data ?? []

  return (
    <section className="panel" aria-labelledby="history-title">
      <h2 id="history-title" className="panel__title">
        Histórico individual
      </h2>
      {manager ? (
        <label className="field">
          <span className="label">Pessoa</span>
          <select className="input" value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value={person.id}>{person.name} (eu)</option>
            {(people.data ?? [])
              .filter((p) => p.id !== person.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.active ? '' : ' (inativo)'}
                </option>
              ))}
          </select>
        </label>
      ) : null}
      {history.error && !history.data ? (
        <ErrorState message={history.error} onRetry={history.reload} />
      ) : history.loading && !history.data ? (
        <Skeleton height={64} count={3} />
      ) : rows.length === 0 ? (
        <EmptyState icon="clock" title="Nenhuma participação registrada">
          Quem inicia, pausa, retoma, registra execução, material ou foto, ou conclui uma OS passa a constar aqui.
        </EmptyState>
      ) : (
        <ul className="rows" aria-busy={history.loading}>
          {rows.map((r) => {
            const body = (
              <>
                <div className="row__main">
                  <strong>
                    {r.code} · {r.title}
                  </strong>
                  <small>
                    {r.sectorName} · {r.origin === 'manual' ? 'adicionado manualmente' : 'participou'} em{' '}
                    <time dateTime={r.joinedAt}>{formatDateTime(r.joinedAt)}</time>
                    {r.lastCompletedAt ? (
                      <>
                        {' '}
                        · concluída em <time dateTime={r.lastCompletedAt}>{formatDateTime(r.lastCompletedAt)}</time>
                      </>
                    ) : null}
                  </small>
                </div>
                <StatusBadge status={r.status} />
              </>
            )
            return (
              <li key={r.workOrderId}>
                {r.canOpen ? (
                  <Link className="row row-link" to={`/os/${r.code}`}>
                    {body}
                  </Link>
                ) : (
                  <div className="row" title="OS de outro setor: sem acesso aos detalhes">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default function ProfilePage() {
  const user = useProfile()
  const { signOut } = useAuth()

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
          {/* Em telas estreitas a barra lateral (com o Sair) fica oculta; no desktop o Sair já está nela. */}
          <button type="button" className="btn btn--ghost mobile-only" onClick={() => signOut()}>
            <Icon name="logout" size={18} />
            Sair
          </button>
        </div>
      </section>
      <IndividualHistory person={user} manager={user.role === 'gestor'} />
    </div>
  )
}
