import { useDeferredValue, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Priority, Status } from '../../types/domain'
import { useProfile } from '../../app/auth'
import { PRIORITY_LABEL, PRIORITY_ORDER, STATUS_LABEL, STATUS_ORDER } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui'
import { WorkOrderCard } from './WorkOrderCard'
import { fetchWorkOrders, useCatalogs, useResource, type WorkOrderFilters } from './api'

const PAGE_SIZE = 20

const isStatus = (v: string | null): v is Status => STATUS_ORDER.includes(v as Status)
const isPriority = (v: string | null): v is Priority => PRIORITY_ORDER.includes(v as Priority)
const isDate = (v: string | null): v is string => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v))
const isUuid = (v: string | null): v is string =>
  Boolean(v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v))

export default function WorkOrdersListPage() {
  const profile = useProfile()
  const manager = profile.role === 'gestor'
  const catalogs = useCatalogs()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('busca') ?? '')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const search = useDeferredValue(query).trim()

  const filters: WorkOrderFilters = {
    status: isStatus(params.get('status')) ? (params.get('status') as Status) : null,
    priority: isPriority(params.get('prioridade')) ? (params.get('prioridade') as Priority) : null,
    // O filtro de setor só existe para gestores; funcionários já são limitados ao próprio setor pelo banco.
    sectorId: manager && isUuid(params.get('setor')) ? params.get('setor') : null,
    categoryId: isUuid(params.get('categoria')) ? params.get('categoria') : null,
    from: isDate(params.get('de')) ? params.get('de') : null,
    to: isDate(params.get('ate')) ? params.get('ate') : null,
    search,
  }
  const locations = catalogs.data?.locations
  const page = useResource(`wo-list:${JSON.stringify(filters)}:${limit}:${locations ? 'l' : '-'}`, () =>
    fetchWorkOrders(filters, limit, locations ?? []),
  )

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    setLimit(PAGE_SIZE)
  }

  const filtered = Boolean(
    filters.status || filters.priority || filters.sectorId || filters.categoryId || filters.from || filters.to || search,
  )
  const counts = page.data?.counts
  const allCount = counts ? STATUS_ORDER.reduce((sum, s) => sum + counts[s], 0) : null
  const total = page.data?.total ?? 0
  const items = page.data?.items ?? []

  return (
    <div className="page">
      <PageHeader
        title={manager ? 'Ordens de serviço' : 'OS do setor'}
        subtitle={manager ? 'Todas as OS, de todos os setores.' : `${profile.sectorName ?? 'Setor não definido'}.`}
        actions={
          manager ? (
            <Link className="btn btn--primary" to="/os/nova">
              <Icon name="plus" size={18} />
              Nova OS
            </Link>
          ) : null
        }
      />

      <div className="toolbar">
        <label className="search">
          <span className="visually-hidden">Buscar OS</span>
          <Icon name="search" size={18} />
          <input
            className="input"
            type="search"
            name="busca"
            autoComplete="off"
            placeholder="Buscar por código, título ou local…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(PAGE_SIZE)
            }}
          />
        </label>
        <div className="chips" role="group" aria-label="Filtrar por status">
          <button type="button" className="chip" aria-pressed={!filters.status} onClick={() => setParam('status', null)}>
            Todas {allCount !== null ? <span className="chip__count">{allCount}</span> : null}
          </button>
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              className="chip"
              aria-pressed={filters.status === s}
              onClick={() => setParam('status', filters.status === s ? null : s)}
            >
              {STATUS_LABEL[s]} {counts ? <span className="chip__count">{counts[s]}</span> : null}
            </button>
          ))}
        </div>
        <div className="filters-row">
          {manager ? (
            <label className="field">
              <span className="label">Setor</span>
              <select className="select" value={filters.sectorId ?? ''} onChange={(e) => setParam('setor', e.target.value || null)}>
                <option value="">Todos os setores</option>
                {(catalogs.data?.sectors ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.active ? s.name : `${s.name} (inativo)`}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="field">
            <span className="label">Prioridade</span>
            <select
              className="select"
              value={filters.priority ?? ''}
              onChange={(e) => setParam('prioridade', e.target.value || null)}
            >
              <option value="">Todas as prioridades</option>
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Categoria</span>
            <select
              className="select"
              value={filters.categoryId ?? ''}
              onChange={(e) => setParam('categoria', e.target.value || null)}
            >
              <option value="">Todas as categorias</option>
              {(catalogs.data?.categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.active ? c.name : `${c.name} (inativa)`}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Aberta de</span>
            <input
              className="input"
              type="date"
              name="de"
              value={filters.from ?? ''}
              max={filters.to ?? undefined}
              onChange={(e) => setParam('de', e.target.value || null)}
            />
          </label>
          <label className="field">
            <span className="label">até</span>
            <input
              className="input"
              type="date"
              name="ate"
              value={filters.to ?? ''}
              min={filters.from ?? undefined}
              onChange={(e) => setParam('ate', e.target.value || null)}
            />
          </label>
        </div>
      </div>

      {page.error && !page.loading ? (
        <ErrorState message={page.error} onRetry={page.reload} />
      ) : page.loading && !page.data ? (
        <Skeleton height={96} count={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="search"
          title={filtered ? 'Nenhuma OS encontrada' : 'Nenhuma OS por aqui'}
          action={
            filtered ? (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setQuery('')
                  setParams(new URLSearchParams(), { replace: true })
                }}
              >
                Limpar filtros
              </button>
            ) : null
          }
        >
          {filtered
            ? 'Tente outro termo ou remova filtros.'
            : manager
              ? 'Use “Nova OS” para abrir a primeira ordem de serviço.'
              : 'Quando um gestor abrir uma OS, ela aparece aqui.'}
        </EmptyState>
      ) : (
        <>
          <p className="result-count" aria-live="polite">
            {total} OS {filtered ? (total === 1 ? 'encontrada' : 'encontradas') : 'no total'}
          </p>
          <ul className="wo-list wo-list--grid" aria-busy={page.loading}>
            {items.map((wo) => (
              <WorkOrderCard key={wo.id} wo={wo} showSector={manager} />
            ))}
          </ul>
          {total > items.length ? (
            <button
              type="button"
              className="btn btn--secondary btn--block"
              disabled={page.loading}
              onClick={() => setLimit((n) => n + PAGE_SIZE)}
            >
              {page.loading ? 'Carregando…' : `Carregar mais (${total - items.length} restantes)`}
            </button>
          ) : null}
        </>
      )}
    </div>
  )
}
