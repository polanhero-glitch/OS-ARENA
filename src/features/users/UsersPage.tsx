import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { Role } from '../../types/domain'
import { errorMessage, useDemo } from '../../app/demo-store'
import { useLookup } from '../../app/use-lookup'
import { useToast } from '../../app/toast'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { Avatar, PageHeader, SubmitButton } from '../../components/ui'

function CreateUserSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, actions } = useDemo()
  const notify = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('funcionario')
  const [sectorId, setSectorId] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (name.trim().length < 3) next.name = 'Informe o nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Informe um e-mail válido.'
    if (role === 'funcionario' && !sectorId) next.sectorId = 'Funcionário precisa pertencer a um setor.'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    setBusy(true)
    setFormError('')
    try {
      await actions.createUser({ name, email, role, sectorId: sectorId || null })
      notify('Usuário criado.', 'success')
      setName('')
      setEmail('')
      setSectorId('')
      onClose()
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} title="Novo usuário" onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        {formError ? (
          <p className="form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <label className="field">
          <span className="label">Nome</span>
          <input className="input" name="name" autoComplete="off" value={name} aria-invalid={Boolean(errors.name)} onChange={(e) => setName(e.target.value)} />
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
            placeholder="nome@exemplo.invalid…"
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
          <select className="select" name="sectorId" value={sectorId} aria-invalid={Boolean(errors.sectorId)} onChange={(e) => setSectorId(e.target.value)}>
            <option value="">{role === 'gestor' ? 'Sem setor' : 'Escolha…'}</option>
            {state.sectors
              .filter((s) => s.active)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
          {errors.sectorId ? <span className="error-text">{errors.sectorId}</span> : null}
        </label>
        <p className="hint">Protótipo: nenhuma senha é criada ou enviada. Na versão real, o gestor define uma senha temporária.</p>
        <div className="btn-row">
          <SubmitButton busy={busy}>Criar usuário</SubmitButton>
        </div>
      </form>
    </Sheet>
  )
}

export default function UsersPage() {
  const { state } = useDemo()
  const lookup = useLookup()
  const [creating, setCreating] = useState(false)
  const groups = [
    { title: 'Gestores', users: state.users.filter((u) => u.role === 'gestor') },
    { title: 'Funcionários', users: state.users.filter((u) => u.role === 'funcionario') },
  ]

  return (
    <div className="page">
      <PageHeader
        title="Usuários"
        subtitle="Cada funcionário pertence a exatamente um setor."
        back={{ to: '/mais', label: 'Mais' }}
        actions={
          <button type="button" className="btn btn--primary" onClick={() => setCreating(true)}>
            <Icon name="plus" size={18} />
            Novo usuário
          </button>
        }
      />
      {groups.map((g) => (
        <section key={g.title} className="panel" aria-labelledby={`g-${g.title}`}>
          <h2 id={`g-${g.title}`} className="panel__title">
            {g.title}
          </h2>
          <ul className="rows">
            {g.users.map((u) => (
              <li key={u.id}>
                <Link className="row row-link" to={`/usuarios/${u.id}`}>
                  <span className="person" style={{ background: 'none', padding: 0 }}>
                    <Avatar name={u.name} />
                    <span className="row__main">
                      <strong>{u.name}</strong>
                      <span className="muted">
                        {u.sectorId ? lookup.sector(u.sectorId) : 'Sem setor'}
                        {u.active ? '' : ' · Inativo'}
                      </span>
                    </span>
                  </span>
                  <Icon name="back" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <CreateUserSheet open={creating} onClose={() => setCreating(false)} />
    </div>
  )
}
