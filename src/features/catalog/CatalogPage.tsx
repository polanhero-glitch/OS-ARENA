import { useState, type FormEvent } from 'react'
import type { CatalogItem } from '../../types/domain'
import { errorMessage, useDemo, type CatalogKind } from '../../app/demo-store'
import { useToast } from '../../app/toast'
import { Icon } from '../../components/Icon'
import { PageHeader, SubmitButton } from '../../components/ui'

const COPY: Record<CatalogKind, { title: string; singular: string; hint: string; added: string }> = {
  sectors: { title: 'Setores', singular: 'setor', hint: 'As OS são distribuídas por setor. Nomes fictícios até a confirmação dos setores reais.', added: 'Setor adicionado.' },
  categories: { title: 'Categorias', singular: 'categoria', hint: 'Tipo de serviço da OS.', added: 'Categoria adicionada.' },
  locations: { title: 'Locais', singular: 'local', hint: 'Onde o serviço será executado.', added: 'Local adicionado.' },
}

function CatalogRow({ kind, item }: { kind: CatalogKind; item: CatalogItem }) {
  const { actions } = useDemo()
  const notify = useToast()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(item.name)
  const [busy, setBusy] = useState(false)

  const run = async (task: () => Promise<unknown>, message: string) => {
    setBusy(true)
    try {
      await task()
      notify(message, 'success')
      return true
    } catch (err) {
      notify(errorMessage(err), 'error')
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
            if (!name.trim()) return
            if (await run(() => actions.renameCatalogItem(kind, item.id, name), 'Nome atualizado.')) setEditing(false)
          }}
        >
          <label className="field">
            <span className="visually-hidden">Novo nome</span>
            <input className="input" autoComplete="off" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <SubmitButton busy={busy} className="btn btn--primary btn--sm">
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

  return (
    <li className="row">
      <div className="row__main">
        <strong>{item.name}</strong>
        <span className="muted">{item.active ? 'Ativo' : 'Inativo — não aparece em novas OS'}</span>
      </div>
      <div className="btn-row">
        <button type="button" className="icon-btn" aria-label={`Renomear ${item.name}`} onClick={() => setEditing(true)}>
          <Icon name="edit" size={18} />
        </button>
        <SubmitButton
          type="button"
          busy={busy}
          busyLabel="…"
          className="btn btn--ghost btn--sm"
          onClick={() => void run(() => actions.toggleCatalogItem(kind, item.id), item.active ? 'Desativado.' : 'Reativado.')}
        >
          {item.active ? 'Desativar' : 'Reativar'}
        </SubmitButton>
      </div>
    </li>
  )
}

export default function CatalogPage({ kind }: { kind: CatalogKind }) {
  const { state, actions } = useDemo()
  const notify = useToast()
  const copy = COPY[kind]
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      setError('Informe um nome com pelo menos 2 caracteres.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await actions.addCatalogItem(kind, name)
      notify(copy.added, 'success')
      setName('')
    } catch (err) {
      setError(errorMessage(err))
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
              value={name}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'catalog-error' : undefined}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
            />
          </label>
          <SubmitButton busy={busy} busyLabel="Adicionando…">
            <Icon name="plus" size={18} />
            Adicionar
          </SubmitButton>
        </div>
        {error ? (
          <p id="catalog-error" className="error-text">
            {error}
          </p>
        ) : null}
      </form>
      <section className="panel" aria-label={copy.title}>
        <ul className="rows">
          {state[kind].map((item) => (
            <CatalogRow key={item.id} kind={kind} item={item} />
          ))}
        </ul>
      </section>
    </div>
  )
}
