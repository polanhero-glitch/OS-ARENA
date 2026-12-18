import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { Priority } from '../../types/domain'
import { errorMessage, useDemo, type WorkOrderInput } from '../../app/demo-store'
import { useToast } from '../../app/toast'
import { useOnline } from '../../lib/hooks'
import { PRIORITY_LABEL, PRIORITY_ORDER } from '../../lib/format'
import { EmptyState, PageHeader, SubmitButton } from '../../components/ui'

const EMPTY: WorkOrderInput = {
  title: '',
  description: '',
  categoryId: '',
  sectorId: '',
  locationId: '',
  locationDetail: '',
  priority: 'media',
  requiresSafety: false,
}

type Errors = Partial<Record<keyof WorkOrderInput, string>>

function validate(v: WorkOrderInput): Errors {
  const e: Errors = {}
  if (v.title.trim().length < 5) e.title = 'Informe um título com pelo menos 5 caracteres.'
  if (v.description.trim().length < 10) e.description = 'Descreva o problema (mínimo de 10 caracteres).'
  if (!v.sectorId) e.sectorId = 'Escolha o setor responsável.'
  if (!v.categoryId) e.categoryId = 'Escolha uma categoria.'
  if (!v.locationId) e.locationId = 'Escolha o local.'
  return e
}

export default function WorkOrderFormPage() {
  const { code } = useParams()
  const { state, actions } = useDemo()
  const notify = useToast()
  const navigate = useNavigate()
  const online = useOnline()
  const existing = code ? state.workOrders.find((w) => w.code === code) : undefined
  const editing = Boolean(code)

  const [values, setValues] = useState<WorkOrderInput>(() =>
    existing
      ? {
          title: existing.title,
          description: existing.description,
          categoryId: existing.categoryId,
          sectorId: existing.sectorId,
          locationId: existing.locationId,
          locationDetail: existing.locationDetail,
          priority: existing.priority,
          requiresSafety: existing.requiresSafety,
        }
      : EMPTY,
  )
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  if (editing && !existing) {
    return (
      <div className="page">
        <PageHeader title="OS não encontrada" back={{ to: '/os', label: 'Ordens de serviço' }} />
        <EmptyState icon="search" title={`Não encontramos a ${code}`} />
      </div>
    )
  }

  const set = <K extends keyof WorkOrderInput>(key: K, value: WorkOrderInput[K]) => {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validate(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    setBusy(true)
    setFormError('')
    try {
      if (existing) {
        await actions.updateWorkOrder(existing.id, values)
        notify('Alterações salvas.', 'success')
        navigate(`/os/${existing.code}`)
      } else {
        const newCode = await actions.createWorkOrder(values)
        notify(`${newCode} aberta e enviada ao setor.`, 'success')
        navigate(`/os/${newCode}`)
      }
    } catch (err) {
      // Mantém tudo o que foi digitado para tentar de novo.
      setFormError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const activeOrCurrent = <T extends { id: string; active: boolean }>(list: T[], current: string) =>
    list.filter((item) => item.active || item.id === current)

  const fieldProps = (key: keyof WorkOrderInput) => ({
    name: key,
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? `${key}-error` : undefined,
  })
  const fieldError = (key: keyof WorkOrderInput) =>
    errors[key] ? (
      <span id={`${key}-error`} className="error-text">
        {errors[key]}
      </span>
    ) : null

  return (
    <div className="page">
      <PageHeader
        title={existing ? `Editar ${existing.code}` : 'Nova OS'}
        subtitle={existing ? undefined : 'A OS vai para o setor escolhido. Qualquer funcionário do setor pode executá-la.'}
        back={existing ? { to: `/os/${existing.code}`, label: existing.code } : { to: '/os', label: 'Ordens de serviço' }}
      />
      <form className="form panel" onSubmit={submit} noValidate>
        {formError ? (
          <p className="form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <label className="field">
          <span className="label">Título</span>
          <input
            className="input"
            autoComplete="off"
            placeholder="Ex.: Tomada sem energia na recepção…"
            value={values.title}
            onChange={(e) => set('title', e.target.value)}
            {...fieldProps('title')}
          />
          {fieldError('title')}
        </label>
        <label className="field">
          <span className="label">Descrição do problema</span>
          <textarea
            className="textarea"
            rows={4}
            value={values.description}
            onChange={(e) => set('description', e.target.value)}
            {...fieldProps('description')}
          />
          {fieldError('description')}
        </label>
        <div className="form-grid form-grid--2">
          <label className="field">
            <span className="label">Setor responsável</span>
            <select className="select" value={values.sectorId} onChange={(e) => set('sectorId', e.target.value)} {...fieldProps('sectorId')}>
              <option value="">Escolha…</option>
              {activeOrCurrent(state.sectors, values.sectorId).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {fieldError('sectorId')}
          </label>
          <label className="field">
            <span className="label">Categoria</span>
            <select className="select" value={values.categoryId} onChange={(e) => set('categoryId', e.target.value)} {...fieldProps('categoryId')}>
              <option value="">Escolha…</option>
              {activeOrCurrent(state.categories, values.categoryId).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {fieldError('categoryId')}
          </label>
          <label className="field">
            <span className="label">Local</span>
            <select className="select" value={values.locationId} onChange={(e) => set('locationId', e.target.value)} {...fieldProps('locationId')}>
              <option value="">Escolha…</option>
              {activeOrCurrent(state.locations, values.locationId).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            {fieldError('locationId')}
          </label>
          <label className="field">
            <span className="label">Complemento do local (opcional)</span>
            <input
              className="input"
              name="locationDetail"
              autoComplete="off"
              placeholder="Ex.: Sala 12, 2º andar…"
              value={values.locationDetail}
              onChange={(e) => set('locationDetail', e.target.value)}
            />
          </label>
        </div>
        <fieldset className="segmented">
          <legend>Prioridade</legend>
          {PRIORITY_ORDER.map((p) => (
            <label key={p}>
              <input type="radio" name="priority" checked={values.priority === p} onChange={() => set('priority', p as Priority)} />
              <span>{PRIORITY_LABEL[p]}</span>
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input type="checkbox" name="requiresSafety" checked={values.requiresSafety} onChange={(e) => set('requiresSafety', e.target.checked)} />
          <span>
            <strong>Exige registro de segurança</strong>
            <br />
            <span className="hint">Ao concluir, o executor informa riscos, precauções, EPI, isolamento e bloqueio.</span>
          </span>
        </label>
        <div className="btn-row">
          <SubmitButton busy={busy} disabled={!online} busyLabel={existing ? 'Salvando…' : 'Abrindo OS…'}>
            {existing ? 'Salvar alterações' : 'Abrir OS'}
          </SubmitButton>
          <Link className="btn btn--ghost" to={existing ? `/os/${existing.code}` : '/os'}>
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}
