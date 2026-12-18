import { useState } from 'react'
import { useParams } from 'react-router'
import { errorMessage, useCurrentUser, useDemo } from '../../app/demo-store'
import { useToast } from '../../app/toast'
import { Avatar, EmptyState, PageHeader, SubmitButton } from '../../components/ui'
import { IndividualHistory } from '../profile/ProfilePage'

export default function UserDetailPage() {
  const { id } = useParams()
  const me = useCurrentUser()
  const { state, actions } = useDemo()
  const notify = useToast()
  const person = state.users.find((u) => u.id === id)
  const [sectorId, setSectorId] = useState(person?.sectorId ?? '')
  const [busy, setBusy] = useState<'sector' | 'active' | null>(null)

  if (!person) {
    return (
      <div className="page">
        <PageHeader title="Usuário não encontrado" back={{ to: '/usuarios', label: 'Usuários' }} />
        <EmptyState icon="users" title="Este usuário não existe" />
      </div>
    )
  }

  const save = async (kind: 'sector' | 'active', task: () => Promise<unknown>, message: string) => {
    setBusy(kind)
    try {
      await task()
      notify(message, 'success')
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setBusy(null)
    }
  }

  const isStaff = person.role === 'funcionario'

  return (
    <div className="page">
      <PageHeader title={person.name} subtitle={person.role === 'gestor' ? 'Gestor' : 'Funcionário'} back={{ to: '/usuarios', label: 'Usuários' }} />
      <section className="panel" aria-label="Cadastro">
        <div className="person" style={{ background: 'none', padding: 0 }}>
          <Avatar name={person.name} large />
          <div className="row__main">
            <strong>{person.name}</strong>
            <span className="muted">{person.email}</span>
            <span className="muted">{person.active ? 'Ativo' : 'Inativo — não consegue entrar'}</span>
          </div>
        </div>
        <form
          className="filters-row"
          onSubmit={(e) => {
            e.preventDefault()
            if (isStaff && !sectorId) {
              notify('Funcionário precisa pertencer a um setor.', 'error')
              return
            }
            void save('sector', () => actions.updateUser(person.id, { sectorId: sectorId || null }), 'Setor atualizado.')
          }}
        >
          <label className="field">
            <span className="label">Setor</span>
            <select className="select" value={sectorId} onChange={(e) => setSectorId(e.target.value)}>
              {!isStaff ? <option value="">Sem setor</option> : null}
              {state.sectors
                .filter((s) => s.active || s.id === person.sectorId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </label>
          <SubmitButton busy={busy === 'sector'} className="btn btn--secondary" disabled={sectorId === (person.sectorId ?? '')}>
            Salvar setor
          </SubmitButton>
        </form>
        <p className="hint">Ao trocar de setor, a pessoa passa a ver só as OS do novo setor; o histórico individual continua.</p>
        {person.id !== me.id ? (
          <div className="btn-row">
            <SubmitButton
              type="button"
              busy={busy === 'active'}
              className={person.active ? 'btn btn--danger-outline' : 'btn btn--secondary'}
              onClick={() =>
                void save(
                  'active',
                  () => actions.updateUser(person.id, { active: !person.active }),
                  person.active ? 'Usuário desativado.' : 'Usuário reativado.',
                )
              }
            >
              {person.active ? 'Desativar usuário' : 'Reativar usuário'}
            </SubmitButton>
          </div>
        ) : null}
      </section>
      <IndividualHistory person={person} />
    </div>
  )
}
