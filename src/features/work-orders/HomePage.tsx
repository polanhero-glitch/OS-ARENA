import { Link } from 'react-router'
import type { User, WorkOrder } from '../../types/domain'
import { useCurrentUser, useDemo } from '../../app/demo-store'
import { useLookup } from '../../app/use-lookup'
import { useSimulatedLoad } from '../../lib/hooks'
import { firstName } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { EmptyState, PageHeader, Skeleton } from '../../components/ui'
import { WorkOrderCard } from './WorkOrderCard'
import { byPriority, concludedAt, isActive, isToday, visibleTo } from './selectors'

function ManagerHome({ user, orders }: { user: User; orders: WorkOrder[] }) {
  const count = (status: WorkOrder['status']) => orders.filter((wo) => wo.status === status).length
  const stats = [
    { label: 'Abertas', value: count('aberta'), bar: 'var(--st-aberta)', to: '/os?status=aberta' },
    { label: 'Em andamento', value: count('em_andamento'), bar: 'var(--st-andamento)', to: '/os?status=em_andamento' },
    { label: 'Pausadas', value: count('pausada'), bar: 'var(--st-pausada)', to: '/os?status=pausada' },
    {
      label: 'Concluídas hoje',
      value: orders.filter((wo) => wo.status === 'concluida' && isToday(concludedAt(wo))).length,
      bar: 'var(--st-concluida)',
      to: '/os?status=concluida',
    },
  ]
  const waiting = orders
    .filter((wo) => wo.status === 'aberta' && (wo.priority === 'urgente' || wo.priority === 'alta'))
    .sort(byPriority)

  return (
    <div className="page">
      <PageHeader
        title={`Olá, ${firstName(user.name)}`}
        subtitle="Visão geral das ordens de serviço de todos os setores."
        actions={
          <Link className="btn btn--primary" to="/os/nova">
            <Icon name="plus" size={18} />
            Nova OS
          </Link>
        }
      />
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
        {waiting.length === 0 ? (
          <EmptyState icon="check" title="Nada urgente esperando">
            Todas as OS urgentes ou de prioridade alta já foram iniciadas.
          </EmptyState>
        ) : (
          <ul className="wo-list wo-list--grid">
            {waiting.map((wo) => (
              <WorkOrderCard key={wo.id} wo={wo} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function StaffHome({ user, orders }: { user: User; orders: WorkOrder[] }) {
  const lookup = useLookup()
  const mine = orders.filter(
    (wo) => (wo.status === 'em_andamento' || wo.status === 'pausada') && wo.participantIds.includes(user.id),
  )
  const sector = orders.filter((wo) => isActive(wo) && !mine.includes(wo)).sort(byPriority)

  return (
    <div className="page">
      <PageHeader
        title={`Olá, ${firstName(user.name)}`}
        subtitle={`Setor ${lookup.sector(user.sectorId)}. Você vê e executa as OS do seu setor.`}
      />
      <section className="detail__col" aria-labelledby="mine-title">
        <h2 id="mine-title" className="section-title">
          Minhas em andamento
        </h2>
        {mine.length === 0 ? (
          <EmptyState icon="wrench" title="Você não tem OS em andamento">
            Escolha uma OS do setor abaixo e toque em Iniciar.
          </EmptyState>
        ) : (
          <ul className="wo-list wo-list--grid">
            {mine.map((wo) => (
              <WorkOrderCard key={wo.id} wo={wo} showSector={false} />
            ))}
          </ul>
        )}
      </section>
      <section className="detail__col" aria-labelledby="sector-title">
        <h2 id="sector-title" className="section-title">
          OS ativas do setor
        </h2>
        {sector.length === 0 ? (
          <EmptyState icon="check" title="Nenhuma OS pendente no setor" />
        ) : (
          <ul className="wo-list wo-list--grid">
            {sector.map((wo) => (
              <WorkOrderCard key={wo.id} wo={wo} showSector={false} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function HomePage() {
  const user = useCurrentUser()
  const { state } = useDemo()
  const ready = useSimulatedLoad()
  const orders = visibleTo(user, state.workOrders)

  if (!ready) {
    return (
      <div className="page">
        <Skeleton height={48} />
        <Skeleton height={88} count={2} />
      </div>
    )
  }
  return user.role === 'gestor' ? <ManagerHome user={user} orders={orders} /> : <StaffHome user={user} orders={orders} />
}
