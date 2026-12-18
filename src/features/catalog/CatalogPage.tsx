import { useState, type FormEvent } from 'react'
import type { CatalogItem } from '../../types/domain'
import { useToast } from '../../app/toast'
import { useOnline } from '../../lib/hooks'
import { Icon } from '../../components/Icon'
import { EmptyState, ErrorState, PageHeader, Skeleton, SubmitButton } from '../../components/ui'
import {
  addCatalogItem,
  apiErrorMessage,
  fetchCatalog,
  updateCatalogItem,
  useResource,
  type CatalogKind,
} from '../work-orders/api'

const COPY: Record<CatalogKind, { title: string; singular: string; hint: string; added: string }> = {
  sectors: { title: 'Setores', singular: 'setor', hint: 'As OS são distribuídas por setor. Nomes fictícios até a confirmação dos setores reais.', added: 'Setor adicionado.' },
  categories: { title: 'Categorias', singular: 'categoria', hint: 'Tipo de serviço da OS.', added: 'Categoria adicionada.' },
  locations: { title: 'Locais', singular: 'local', hint: 'Onde o serviço será executado.', added: 'Local adicionado.' },
}

const NAME_MIN = 2
const NAME_MAX = 60

function validateName(name: string) {
  const n = name.trim().length
  if (n < NAME_MIN || n > NAME_MAX) return `Informe um nome entre ${NAME_MIN} e ${NAME_MAX} caracteres.`
  return ''
}

function CatalogRow({ kind, item, onChanged }: { kind: CatalogKind; item: CatalogItem; onChanged: () => void }) {
  const notify = useToast()
  const online = useOnline()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(item.name)
  const [busy, setBusy] = useState(false)

  const run = async (task: () => Promise<unknown>, message: string) => {
    setBusy(true)
    try {
      await task()
      notify(message, 'success')
      onChanged()
      return true
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <li className="row">
        <form
          className="filters-row"
          style={{ flex: 1 }}
          onSubmit={async (e) => {
            e.preventDefault()
            const problem = validateName(name)
            if (problem) {
              notify(problem, 'error')
              return
            }
            if (await run(() => updateCatalogItem(kind, item.id, { name }), 'Nome atualizado.')) setEditing(false)
          }}
        >
          <label className="field">
            <span className="visually-hidden">Novo nome</span>
            <input
              className="input"
              autoComplete="off"
              autoFocus
              maxLength={NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <SubmitButton busy={busy} disabled={!online} className="btn btn--primary btn--sm">
            Salvar
          </SubmitButton>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setName(item.name)
              setEditing(false)
            }}
          >
            Cancelar
          </button>
        </form>
      </li>
    )
  }

  const toggle = () => {
    if (item.active) {
      const ok = window.confirm(
        `Desativar "${item.name}"? Ele deixa de aparecer para novas OS e para os funcionários. As OS existentes não mudam.`,
      )
      if (!ok) return
    }
    void run(() => updateCatalogItem(kind, item.id, { active: !item.active }), item.active ? 'Desativado.' : 'Reativado.')
  }

  return (
    <li className="row">
      <div className="row__main">
        <strong>{item.name}</strong>
        <span className="muted">{item.active ? 'Ativo' : 'Inativo — não aparece em novas OS'}</span>
      </div>
      <div className="btn-row">
        <button
          type="button"
          className="icon-btn"
          aria-label={`Renomear ${item.name}`}
          disabled={!online}
          onClick={() => setEditing(true)}
        >
          <Icon name="edit" size={18} />
        </button>
        <SubmitButton
          type="button"
          busy={busy}
          busyLabel="…"
          disabled={!online}
          className="btn btn--ghost btn--sm"
          onClick={toggle}
        >
          {item.active ? 'Desativar' : 'Reativar'}
        </SubmitButton>
      </div>
    </li>
  )
}

export default function CatalogPage({ kind }: { kind: CatalogKind }) {
  const notify = useToast()
  const online = useOnline()
  const copy = COPY[kind]
  const res = useResource(`catalog:${kind}`, () => fetchCatalog(kind))
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = validateName(name)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError('')
    try {
      await addCatalogItem(kind, name)
      notify(copy.added, 'success')
      setName('')
      res.reload()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <PageHeader title={copy.title} subtitle={copy.hint} back={{ to: '/mais', label: 'Mais' }} />
      <form className="panel form" onSubmit={submit} noValidate>
        <div className="filters-row">
          <label className="field">
            <span className="label">Novo {copy.singular}</span>
            <input
              className="input"
              name="nome"
              autoComplete="off"
              maxLength={NAME_MAX}
              value={name}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'catalog-error' : undefined}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
            />
          </label>
          <SubmitButton busy={busy} busyLabel="Adicionando…" disabled={!online}>
            <Icon name="plus" size={18} />
            Adicionar
          </SubmitButton>
        </div>
        {error ? (
          <p id="catalog-error" className="error-text" role="alert">
            {error}
          </p>
        ) : null}
      </form>
      {!res.data && res.error ? (
        <ErrorState message={res.error} onRetry={res.reload} />
      ) : !res.data ? (
        <Skeleton height={56} count={3} />
      ) : res.data.length === 0 ? (
        <EmptyState icon="tag" title={`Nenhum ${copy.singular} cadastrado`} />
      ) : (
        <section className="panel" aria-label={copy.title} aria-busy={res.loading}>
          <ul className="rows">
            {res.data.map((item) => (
              <CatalogRow key={`${item.id}:${item.name}`} kind={kind} item={item} onChanged={res.reload} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
