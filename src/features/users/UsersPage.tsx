import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { CatalogItem, Role } from '../../types/domain'
import { useToast } from '../../app/toast'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { Avatar, EmptyState, ErrorState, PageHeader, Skeleton, SubmitButton } from '../../components/ui'
import { fetchCatalog, useResource } from '../work-orders/api'
import { adminErrorMessage, createUser, fetchUsers, type CreatedUser } from './api'
import { TemporaryPassword } from './TemporaryPassword'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function CreateUserSheet({
  open,
  sectors,
  onClose,
  onCreated,
}: {
  open: boolean
  sectors: CatalogItem[]
  onClose: () => void
  onCreated: () => void
}) {
  const notify = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('funcionario')
  const [sectorId, setSectorId] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState<CreatedUser | null>(null)

  const reset = () => {
    setName('')
    setEmail('')
    setRole('funcionario')
    setSectorId('')
    setErrors({})
    setFormError('')
    setCreated(null)
  }

  const close = () => {
    reset()
    onClose()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    const trimmed = name.trim()
    if (trimmed.length < 2 || trimmed.length > 80) next.name = 'Informe o nome (2 a 80 caracteres).'
    if (!EMAIL_RE.test(email.trim())) next.email = 'Informe um e-mail válido.'
    if (role === 'funcionario' && !sectorId) next.sectorId = 'Funcionário precisa pertencer a um setor.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    setBusy(true)
    setFormError('')
    try {
      const result = await createUser({ name: trimmed, email, role, sectorId: sectorId || null })
      setCreated(result)
      notify('Usuário criado.', 'success')
      onCreated()
    } catch (err) {
      setFormError(adminErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} title={created ? 'Usuário criado' : 'Novo usuário'} onClose={close}>
      {created ? (
        <TemporaryPassword email={created.email} password={created.temporaryPassword} onDone={close} />
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          {formError ? (
            <p className="form-error" role="alert">
              {formError}
            </p>
          ) : null}
          <label className="field">
            <span className="label">Nome</span>
            <input
              className="input"
              name="name"
              autoComplete="off"
              maxLength={80}
              value={name}
              aria-invalid={Boolean(errors.name)}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name ? <span className="error-text">{errors.name}</span> : null}
          </label>
          <label className="field">
            <span className="label">E-mail</span>
            <input
              className="input"
              name="email"
              type="email"
              autoComplete="off"
              spellCheck={false}
              placeholder="nome@exemplo.test…"
              value={email}
              aria-invalid={Boolean(errors.email)}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email ? <span className="error-text">{errors.email}</span> : null}
          </label>
          <fieldset className="segmented">
            <legend>Papel</legend>
            {(['funcionario', 'gestor'] as const).map((r) => (
              <label key={r}>
                <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} />
                <span>{r === 'gestor' ? 'Gestor' : 'Funcionário'}</span>
              </label>
            ))}
          </fieldset>
          <label className="field">
            <span className="label">Setor{role === 'gestor' ? ' (opcional)' : ''}</span>
            <select
              className="select"
              name="sectorId"
              value={sectorId}
              aria-invalid={Boolean(errors.sectorId)}
              onChange={(e) => setSectorId(e.target.value)}
            >
              <option value="">{role === 'gestor' ? 'Sem setor' : 'Escolha…'}</option>
              {sectors
                .filter((s) => s.active)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
            {errors.sectorId ? <span className="error-text">{errors.sectorId}</span> : null}
          </label>
          <p className="hint">
            O sistema gera uma senha temporária, mostrada uma única vez. No primeiro acesso, a pessoa é obrigada a trocá-la.
          </p>
          <div className="btn-row">
            <SubmitButton busy={busy} busyLabel="Criando…">
              Criar usuário
            </SubmitButton>
          </div>
        </form>
      )}
    </Sheet>
  )
}

export default function UsersPage() {
  const users = useResource('users', fetchUsers)
  const sectors = useResource('sectors', () => fetchCatalog('sectors'))
  const [creating, setCreating] = useState(false)
  const sectorName = (id: string | null) => (id ? (sectors.data?.find((s) => s.id === id)?.name ?? '—') : 'Sem setor')
  const list = users.data ?? []
  const groups = [
    { key: 'gestores', title: 'Gestores', users: list.filter((u) => u.role === 'gestor') },
    { key: 'funcionarios', title: 'Funcionários', users: list.filter((u) => u.role === 'funcionario') },
  ]

  return (
    <div className="page">
      <PageHeader
        title="Usuários"
        subtitle="Cada funcionário pertence a exatamente um setor."
        back={{ to: '/mais', label: 'Mais' }}
        actions={
          <button type="button" className="btn btn--primary" onClick={() => setCreating(true)} disabled={!sectors.data}>
            <Icon name="plus" size={18} />
            Novo usuário
          </button>
        }
      />
      {users.error ? (
        <ErrorState message={users.error} onRetry={users.reload} />
      ) : !users.data ? (
        <Skeleton height={64} count={4} />
      ) : (
        groups.map((g) => (
          <section key={g.key} className="panel" aria-labelledby={`g-${g.key}`}>
            <h2 id={`g-${g.key}`} className="panel__title">
              {g.title}
            </h2>
            {g.users.length === 0 ? (
              <EmptyState icon="users" title={`Nenhum ${g.key === 'gestores' ? 'gestor' : 'funcionário'} cadastrado`} />
            ) : (
              <ul className="rows">
                {g.users.map((u) => (
                  <li key={u.id}>
                    <Link className="row row-link" to={`/usuarios/${u.id}`}>
                      <span className="person" style={{ background: 'none', padding: 0 }}>
                        <Avatar name={u.name} />
                        <span className="row__main">
                          <strong>{u.name}</strong>
                          <span className="muted">
                            {sectorName(u.sectorId)}
                            {u.active ? '' : ' · Inativo'}
                            {u.active && u.mustChangePassword ? ' · Troca de senha pendente' : ''}
                          </span>
                        </span>
                      </span>
                      <Icon name="back" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}
      <CreateUserSheet open={creating} sectors={sectors.data ?? []} onClose={() => setCreating(false)} onCreated={users.reload} />
    </div>
  )
}
