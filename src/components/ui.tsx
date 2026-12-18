// Peças pequenas e reutilizadas do sistema visual.
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Priority, Status } from '../types/domain'
import { PRIORITY_LABEL, STATUS_LABEL, initials } from '../lib/format'
import { Icon, type IconName } from './Icon'

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABEL[status]}</span>
}

export function PriorityLabel({ priority }: { priority: Priority }) {
  return (
    <span className={`prio prio--${priority}`}>
      {priority === 'urgente' ? <Icon name="alert" size={14} /> : null}
      {PRIORITY_LABEL[priority]}
    </span>
  )
}

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <span className={large ? 'avatar avatar--lg' : 'avatar'} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: ReactNode
  subtitle?: ReactNode
  back?: { to: string; label: string }
  actions?: ReactNode
}) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        {back ? (
          <Link className="back-link" to={back.to}>
            <Icon name="back" size={18} />
            {back.label}
          </Link>
        ) : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="btn-row">{actions}</div> : null}
    </header>
  )
}

export function EmptyState({
  icon = 'list',
  title,
  children,
  action,
}: {
  icon?: IconName
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <Icon name={icon} size={36} />
      <p className="empty__title">{title}</p>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  )
}

/** Falha ao carregar do servidor: mensagem clara e botão para tentar de novo (sem dados de demonstração). */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert">
      <EmptyState
        icon="alert"
        title="Não foi possível carregar"
        action={
          onRetry ? (
            <button type="button" className="btn btn--secondary" onClick={onRetry}>
              Tentar de novo
            </button>
          ) : null
        }
      >
        {message}
      </EmptyState>
    </div>
  )
}

export function Skeleton({ height = 96, count = 1 }: { height?: number; count?: number }) {
  return (
    <div role="status" aria-label="Carregando" style={{ display: 'grid', gap: 10 }}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton" style={{ height }} />
      ))}
    </div>
  )
}

export function SubmitButton({
  busy,
  children,
  busyLabel = 'Salvando…',
  className = 'btn btn--primary',
  disabled = false,
  type = 'submit',
  onClick,
}: {
  busy: boolean
  children: ReactNode
  busyLabel?: string
  className?: string
  disabled?: boolean
  type?: 'submit' | 'button'
  onClick?: () => void
}) {
  return (
    <button type={type} className={className} disabled={busy || disabled} aria-busy={busy} onClick={onClick}>
      {busy ? <span className="spinner" aria-hidden="true" /> : null}
      {busy ? busyLabel : children}
    </button>
  )
}

export function OfflineNotice({
  online,
  message = 'Sem conexão — alterações não serão salvas.',
}: {
  online: boolean
  message?: string
}) {
  return online ? null : (
    <p className="banner banner--offline" role="status">
      <Icon name="offline" />
      {message}
    </p>
  )
}
