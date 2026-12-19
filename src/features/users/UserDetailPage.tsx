import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { useProfile } from '../../app/auth'
import { useToast } from '../../app/toast'
import { Sheet } from '../../components/Sheet'
import { Avatar, EmptyState, ErrorState, PageHeader, Skeleton, SubmitButton } from '../../components/ui'
import { fetchCatalog, useResource } from '../work-orders/api'
import { adminErrorMessage, deactivateUser, fetchUser, reactivateUser, resetUserPassword, updateUser, type ManagedUser } from './api'
import { TemporaryPassword } from './TemporaryPassword'

function EditForm({ person, onSaved }: { person: ManagedUser; onSaved: () => void }) {
  const notify = useToast()
  const sectors = useResource('sectors', () => fetchCatalog('sectors'))
  const [name, setName] = useState(person.name)
  const [sectorId, setSectorId] = useState(person.sectorId ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isStaff = person.role === 'funcionario'

  const dirty = name.trim() !== person.name || sectorId !== (person.sectorId ?? '')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2 || trimmed.length > 80) return setError('Informe o nome (2 a 80 caracteres).')
    if (isStaff && !sectorId) return setError('Funcionário precisa pertencer a um setor.')
    setError('')
    setBusy(true)
    try {
      await updateUser(person.id, { name: trimmed, role: person.role, sectorId: sectorId || null })
      notify('Cadastro atualizado.', 'success')
      onSaved()
    } catch (err) {
      setError(adminErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate aria-label="Editar cadastro">
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <label className="field">
        <span className="label">Nome</span>
        <input className="input" name="name" autoComplete="off" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        <span className="label">Setor</span>
        <select className="select" name="sectorId" value={sectorId} onChange={(e) => setSectorId(e.target.value)} disabled={!sectors.data}>
          {!isStaff ? <option value="">Sem setor</option> : null}
          {(sectors.data ?? [])
            .filter((s) => s.active || s.id === person.sectorId)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </select>
      </label>
      <p className="hint">Ao trocar de setor, a pessoa passa a ver só as OS do novo setor; o histórico individual continua.</p>
      <div className="btn-row">
        <SubmitButton busy={busy} className="btn btn--secondary" disabled={!dirty}>
          Salvar alterações
        </SubmitButton>
      </div>
    </form>
  )
}

export default function UserDetailPage() {
  const { id = '' } = useParams()
  const me = useProfile()
  const notify = useToast()
  const user = useResource(`user:${id}`, () => fetchUser(id))
  const [busy, setBusy] = useState<'active' | 'reset' | null>(null)
  const [tempPassword, setTempPassword] = useState<string | null>(null)

  if (user.error) {
    return (
      <div className="page">
        <PageHeader title="Usuário" back={{ to: '/usuarios', label: 'Usuários' }} />
        <ErrorState message={user.error} onRetry={user.reload} />
      </div>
    )
  }
  if (user.data === undefined) {
    return (
      <div className="page">
        <PageHeader title="Usuário" back={{ to: '/usuarios', label: 'Usuários' }} />
        <Skeleton height={160} />
      </div>
    )
  }
  const person = user.data
  if (!person) {
    return (
      <div className="page">
        <PageHeader title="Usuário não encontrado" back={{ to: '/usuarios', label: 'Usuários' }} />
        <EmptyState icon="users" title="Este usuário não existe" />
      </div>
    )
  }

  const isSelf = person.id === me.id

  const toggleActive = async () => {
    setBusy('active')
    try {
      if (person.active) await deactivateUser(person.id)
      else await reactivateUser(person.id)
      notify(person.active ? 'Usuário desativado.' : 'Usuário reativado.', 'success')
      user.reload()
    } catch (err) {
      notify(adminErrorMessage(err), 'error')
    } finally {
      setBusy(null)
    }
  }

  const reset = async () => {
    setBusy('reset')
    try {
      setTempPassword(await resetUserPassword(person.id))
      user.reload()
    } catch (err) {
      notify(adminErrorMessage(err), 'error')
    } finally {
      setBusy(null)
    }
  }

  const status = !person.active
    ? 'Inativo — não consegue entrar'
    : person.mustChangePassword
      ? 'Ativo · troca de senha pendente no próximo acesso'
      : 'Ativo'

  return (
    <div className="page">
      <PageHeader title={person.name} subtitle={person.role === 'gestor' ? 'Gestor' : 'Funcionário'} back={{ to: '/usuarios', label: 'Usuários' }} />
      <section className="panel" aria-label="Cadastro">
        <div className="person" style={{ background: 'none', padding: 0 }}>
          <Avatar name={person.name} large />
          <div className="row__main">
            <strong>{person.name}</strong>
            <span className="muted" data-testid="user-status">
              {status}
            </span>
          </div>
        </div>
        {isSelf ? (
          <p className="hint">Este é o seu cadastro: por segurança, você não pode alterá-lo, desativá-lo nem gerar senha para si mesmo por aqui.</p>
        ) : (
          <>
            <EditForm key={`${person.name}|${person.sectorId ?? ''}`} person={person} onSaved={user.reload} />
            <div className="btn-row">
              {person.active ? (
                <SubmitButton type="button" busy={busy === 'reset'} busyLabel="Gerando…" className="btn btn--secondary" onClick={() => void reset()}>
                  Gerar nova senha temporária
                </SubmitButton>
              ) : null}
              <SubmitButton
                type="button"
                busy={busy === 'active'}
                className={person.active ? 'btn btn--danger-outline' : 'btn btn--secondary'}
                onClick={() => void toggleActive()}
              >
                {person.active ? 'Desativar usuário' : 'Reativar usuário'}
              </SubmitButton>
            </div>
          </>
        )}
      </section>
      <Sheet open={tempPassword !== null} title="Nova senha temporária" onClose={() => setTempPassword(null)}>
        {tempPassword ? <TemporaryPassword password={tempPassword} onDone={() => setTempPassword(null)} /> : null}
      </Sheet>
    </div>
  )
}
