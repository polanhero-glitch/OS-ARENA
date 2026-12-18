import { useDeferredValue, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Priority, Status } from '../../types/domain'
import { useCurrentUser, useDemo } from '../../app/demo-store'
import { useLookup } from '../../app/use-lookup'
import { useSimulatedLoad } from '../../lib/hooks'
import { PRIORITY_LABEL, PRIORITY_ORDER, STATUS_LABEL, STATUS_ORDER } from '../../lib/format'
import { isManager } from '../../lib/permissions'
import { Icon } from '../../components/Icon'
import { EmptyState, PageHeader, Skeleton } from '../../components/ui'
import { WorkOrderCard } from './WorkOrderCard'
import { byNewest, visibleTo } from './selectors'

const PAGE_SIZE = 8

const isStatus = (v: string | null): v is Status => STATUS_ORDER.includes(v as Status)
const isPriority = (v: string | null): v is Priority => PRIORITY_ORDER.includes(v as Priority)

export default function WorkOrdersListPage() {
  const user = useCurrentUser()
  const { state } = useDemo()
  const lookup = useLookup()
  const ready = useSimulatedLoad()
  const manager = isManager(user)
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const deferredQuery = useDeferredValue(query)

  const status = isStatus(params.get('status')) ? (params.get('status') as Status) : null
  const priority = isPriority(params.get('prioridade')) ? (params.get('prioridade') as Priority) : null
  const sectorId = manager ? params.get('setor') : null

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    setLimit(PAGE_SIZE)
  }

  const visible = visibleTo(user, state.workOrders)
  const term = deferredQuery.trim().toLocaleLowerCase('pt-BR')
  const base = visible.filter(
    (wo) =>
      (!priority || wo.priority === priority) &&
      (!sectorId || wo.sectorId === sectorId) &&
      (!term ||
        wo.code.toLocaleLowerCase('pt-BR').includes(term) ||
        wo.title.toLocaleLowerCase('pt-BR').includes(term) ||
        lookup.location(wo.locationId).toLocaleLowerCase('pt-BR').includes(term)),
  )
  const counts = Object.fromEntries(STATUS_ORDER.map((s) => [s, base.filter((wo) => wo.status === s).length]))
  const results = base.filter((wo) => !status || wo.status === status).sort(byNewest)
  const filtered = Boolean(status || priority || sectorId || term)

  return (
    <div className="page">
      <PageHeader
        title={manager ? 'Ordens de serviço' : 'OS do setor'}
        subtitle={manager ? 'Todas as OS, de todos os setores.' : `Setor ${lookup.sector(user.sectorId)}.`}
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
          <button type="button" className="chip" aria-pressed={!status} onClick={() => setParam('status', null)}>
            Todas <span className="chip__count">{base.length}</span>
          </button>
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              className="chip"
              aria-pressed={status === s}
              onClick={() => setParam('status', status === s ? null : s)}
            >
              {STATUS_LABEL[s]} <span className="chip__count">{counts[s]}</span>
            </button>
          ))}
        </div>
        <div className="filters-row">
          {manager ? (
            <label className="field">
              <span className="label">Setor</span>
              <select className="select" value={sectorId ?? ''} onChange={(e) => setParam('setor', e.target.value || null)}>
                <option value="">Todos os setores</option>
                {state.sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="field">
            <span className="label">Prioridade</span>
            <select className="select" value={priority ?? ''} onChange={(e) => setParam('prioridade', e.target.value || null)}>
              <option value="">Todas as prioridades</option>
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {!ready ? (
        <Skeleton height={96} count={4} />
      ) : results.length === 0 ? (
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
          {filtered ? 'Tente outro termo ou remova filtros.' : 'Quando um gestor abrir uma OS, ela aparece aqui.'}
        </EmptyState>
      ) : (
        <>
          <p className="result-count" aria-live="polite">
            {results.length} OS {filtered ? (results.length === 1 ? 'encontrada' : 'encontradas') : 'no total'}
          </p>
          <ul className="wo-list wo-list--grid">
            {results.slice(0, limit).map((wo) => (
              <WorkOrderCard key={wo.id} wo={wo} showSector={manager} />
            ))}
          </ul>
          {results.length > limit ? (
            <button type="button" className="btn btn--secondary btn--block" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
              Carregar mais ({results.length - limit} restantes)
            </button>
          ) : null}
        </>
      )}
    </div>
  )
}
