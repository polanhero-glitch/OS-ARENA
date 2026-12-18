import { Link } from 'react-router'
import { useProfile } from '../../app/auth'
import { firstName } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui'
import { WorkOrderCard } from './WorkOrderCard'
import { countConcludedToday, countWorkOrders, fetchActiveWorkOrders, useResource } from './api'

const LIST_LIMIT = 12

async function loadManagerHome() {
  const [aberta, emAndamento, pausada, concluidasHoje, waiting] = await Promise.all([
    countWorkOrders('aberta'),
    countWorkOrders('em_andamento'),
    countWorkOrders('pausada'),
    countConcludedToday(),
    fetchActiveWorkOrders({ statuses: ['aberta'], priorities: ['urgente', 'alta'], limit: LIST_LIMIT }),
  ])
  return { aberta, emAndamento, pausada, concluidasHoje, waiting }
}

function Loading() {
  return (
    <div className="page">
      <Skeleton height={48} />
      <Skeleton height={88} count={2} />
    </div>
  )
}

function ManagerHome({ name }: { name: string }) {
  const res = useResource('home:manager', loadManagerHome)
  const header = (
    <PageHeader
      title={`Olá, ${firstName(name)}`}
      subtitle="Visão geral das ordens de serviço de todos os setores."
      actions={
        <Link className="btn btn--primary" to="/os/nova">
          <Icon name="plus" size={18} />
          Nova OS
        </Link>
      }
    />
  )
  if (!res.data && res.error) {
    return (
      <div className="page">
        {header}
        <ErrorState message={res.error} onRetry={res.reload} />
      </div>
    )
  }
  if (!res.data) return <Loading />

  const d = res.data
  const stats = [
    { label: 'Abertas', value: d.aberta, bar: 'var(--st-aberta)', to: '/os?status=aberta' },
    { label: 'Em andamento', value: d.emAndamento, bar: 'var(--st-andamento)', to: '/os?status=em_andamento' },
    { label: 'Pausadas', value: d.pausada, bar: 'var(--st-pausada)', to: '/os?status=pausada' },
    { label: 'Concluídas hoje', value: d.concluidasHoje, bar: 'var(--st-concluida)', to: '/os?status=concluida' },
  ]

  return (
    <div className="page">
      {header}
      <section aria-label="Resumo por status" className="stat-grid">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="stat" style={{ ['--bar' as string]: s.bar }}>
            <span className="stat__value">{s.value}</span>
            <span className="stat__label">{s.label}</span>
          </Link>
        ))}
      </section>
      <section className="detail__col" aria-labelledby="waiting-title">
        <h2 id="waiting-title" className="section-title">
          Urgentes e altas sem início
        </h2>
        {d.waiting.length === 0 ? (
          <EmptyState icon="check" title="Nada urgente esperando">
            Nenhuma OS urgente ou de prioridade alta aguardando início.
          </EmptyState>
        ) : (
          <ul className="wo-list wo-list--grid">
            {d.waiting.map((wo) => (
              <WorkOrderCard key={wo.id} wo={wo} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function StaffHome({ name, sectorName }: { name: string; sectorName: string | null }) {
  // A RLS já limita as OS ao setor do funcionário.
  const res = useResource('home:staff', () =>
    fetchActiveWorkOrders({ statuses: ['aberta', 'em_andamento', 'pausada'], limit: LIST_LIMIT }),
  )
  const header = (
    <PageHeader
      title={`Olá, ${firstName(name)}`}
      subtitle={`${sectorName ? `${sectorName}. ` : ''}Você vê as OS do seu setor.`}
    />
  )
  if (!res.data && res.error) {
    return (
      <div className="page">
        {header}
        <ErrorState message={res.error} onRetry={res.reload} />
      </div>
    )
  }
  if (!res.data) return <Loading />

  return (
    <div className="page">
      {header}
      <section className="detail__col" aria-labelledby="sector-title">
        <h2 id="sector-title" className="section-title">
          OS ativas do setor
        </h2>
        {res.data.length === 0 ? (
          <EmptyState icon="check" title="Nenhuma OS pendente no setor" />
        ) : (
          <ul className="wo-list wo-list--grid">
            {res.data.map((wo) => (
              <WorkOrderCard key={wo.id} wo={wo} showSector={false} />
            ))}
          </ul>
        )}
        <Link className="btn btn--secondary" to="/os">
          Ver todas as OS do setor
        </Link>
      </section>
    </div>
  )
}

export default function HomePage() {
  const profile = useProfile()
  return profile.role === 'gestor' ? (
    <ManagerHome name={profile.name} />
  ) : (
    <StaffHome name={profile.name} sectorName={profile.sectorName} />
  )
}
