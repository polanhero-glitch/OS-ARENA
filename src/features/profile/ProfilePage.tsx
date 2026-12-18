import { useState } from 'react'
import { Link } from 'react-router'
import type { Status, User } from '../../types/domain'
import { useCurrentUser, useDemo } from '../../app/demo-store'
import { useLookup } from '../../app/use-lookup'
import { useToast } from '../../app/toast'
import { STATUS_LABEL, STATUS_ORDER } from '../../lib/format'
import { Avatar, EmptyState, PageHeader } from '../../components/ui'
import { WorkOrderCard } from '../work-orders/WorkOrderCard'
import { byNewest } from '../work-orders/selectors'

const PERIODS = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: 'all', label: 'Todo o período' },
] as const

/** Histórico individual: OS em que a pessoa participou da execução. */
export function IndividualHistory({ person }: { person: User }) {
  const { state } = useDemo()
  const [status, setStatus] = useState<Status | ''>('')
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['value']>('all')
  const [openedAt] = useState(() => Date.now())

  const participated = state.workOrders.filter((wo) => wo.participantIds.includes(person.id))
  const since = period === 'all' ? 0 : openedAt - Number(period) * 86_400_000
  const list = participated
    .filter((wo) => (!status || wo.status === status) && new Date(wo.events.at(-1)?.at ?? wo.createdAt).getTime() >= since)
    .sort(byNewest)
  const totals = STATUS_ORDER.filter((s) => s !== 'aberta').map((s) => ({
    status: s,
    count: participated.filter((wo) => wo.status === s).length,
  }))

  return (
    <section className="detail__col" aria-labelledby="history-title">
      <h2 id="history-title" className="section-title">
        Histórico individual
      </h2>
      <div className="stat-grid">
        {totals.map((t) => (
          <div key={t.status} className="stat">
            <span className="stat__value">{t.count}</span>
            <span className="stat__label">{STATUS_LABEL[t.status]}</span>
          </div>
        ))}
      </div>
      <div className="filters-row">
        <label className="field">
          <span className="label">Período</span>
          <select className="select" value={period} onChange={(e) => setPeriod(e.target.value as typeof period)}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Status</span>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value as Status | '')}>
            <option value="">Todos</option>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {list.length === 0 ? (
        <EmptyState icon="clock" title="Nenhuma OS no histórico">
          {participated.length === 0
            ? 'As OS que a pessoa iniciar, pausar, retomar ou concluir aparecem aqui.'
            : 'Nenhuma OS com esses filtros.'}
        </EmptyState>
      ) : (
        <ul className="wo-list wo-list--grid">
          {list.map((wo) => (
            <WorkOrderCard key={wo.id} wo={wo} />
          ))}
        </ul>
      )}
    </section>
  )
}

export default function ProfilePage() {
  const user = useCurrentUser()
  const { actions } = useDemo()
  const lookup = useLookup()
  const notify = useToast()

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
              {user.sectorId ? ` · Setor ${lookup.sector(user.sectorId)}` : ''}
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
      <section className="panel" aria-labelledby="demo-title">
        <h2 id="demo-title" className="panel__title">
          Dados de demonstração
        </h2>
        <p className="muted">Volta todas as OS e cadastros fictícios ao estado inicial. Afeta só esta aba do navegador.</p>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              if (window.confirm('Restaurar os dados de demonstração? As alterações feitas nesta aba serão perdidas.')) {
                actions.reset()
                notify('Dados de demonstração restaurados.', 'info')
              }
            }}
          >
            Restaurar dados de demonstração
          </button>
        </div>
      </section>
    </div>
  )
}
