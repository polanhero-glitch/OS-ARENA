import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { CatalogItem, Priority } from '../../types/domain'
import { useToast } from '../../app/toast'
import { useOnline } from '../../lib/hooks'
import { PRIORITY_LABEL, PRIORITY_ORDER } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, Skeleton, SubmitButton } from '../../components/ui'
import {
  apiErrorMessage,
  createWorkOrder,
  fetchCatalogs,
  fetchWorkOrderByCode,
  isApiError,
  updateWorkOrder,
  useResource,
  type Catalogs,
  type WorkOrderDetail,
  type WorkOrderInput,
} from './api'

const EMPTY: WorkOrderInput = {
  title: '',
  description: '',
  categoryId: '',
  sectorId: '',
  locationId: '',
  locationDetail: '',
  priority: 'normal',
  requiresSafety: false,
}

type Errors = Partial<Record<keyof WorkOrderInput, string>>

// Mesmos limites dos CHECKs do banco; aqui servem só para orientar quem preenche.
function validate(v: WorkOrderInput): Errors {
  const e: Errors = {}
  const title = v.title.trim().length
  const description = v.description.trim().length
  if (title < 5) e.title = 'Informe um título com pelo menos 5 caracteres.'
  else if (title > 120) e.title = 'O título pode ter no máximo 120 caracteres.'
  if (description < 10) e.description = 'Descreva o problema (mínimo de 10 caracteres).'
  else if (description > 4000) e.description = 'A descrição pode ter no máximo 4000 caracteres.'
  if (!v.sectorId) e.sectorId = 'Escolha o setor responsável.'
  if (!v.categoryId) e.categoryId = 'Escolha uma categoria.'
  if (!v.locationId) e.locationId = 'Escolha o local.'
  if (v.locationDetail.trim().length > 120) e.locationDetail = 'O complemento pode ter no máximo 120 caracteres.'
  return e
}

export default function WorkOrderFormPage() {
  const { code } = useParams()
  const resource = useResource(`wo-form:${code ?? 'nova'}`, async () => {
    const [catalogs, full] = await Promise.all([fetchCatalogs(), code ? fetchWorkOrderByCode(code) : null])
    return { catalogs, existing: full?.wo ?? null }
  })
  const back = code ? { to: `/os/${code}`, label: code } : { to: '/os', label: 'Ordens de serviço' }

  if (resource.error && !resource.loading) {
    return (
      <div className="page">
        <PageHeader title={code ? `Editar ${code}` : 'Nova OS'} back={back} />
        <ErrorState message={resource.error} onRetry={resource.reload} />
      </div>
    )
  }
  if (!resource.data || resource.loading) {
    return (
      <div className="page">
        <PageHeader title={code ? `Editar ${code}` : 'Nova OS'} back={back} />
        <Skeleton height={420} />
      </div>
    )
  }

  const { catalogs, existing } = resource.data
  if (code && !existing) {
    return (
      <div className="page">
        <PageHeader title="OS não encontrada" back={{ to: '/os', label: 'Ordens de serviço' }} />
        <EmptyState icon="search" title={`Não encontramos a ${code}`}>
          Ela pode não existir ou pertencer a outro setor.
        </EmptyState>
      </div>
    )
  }
  if (existing && (existing.status === 'concluida' || existing.status === 'cancelada')) {
    return (
      <div className="page">
        <PageHeader title={`Editar ${existing.code}`} back={back} />
        <EmptyState
          icon="alert"
          title="Esta OS não pode mais ser editada"
          action={
            <Link className="btn btn--secondary" to={`/os/${existing.code}`}>
              Voltar para a OS
            </Link>
          }
        >
          OS concluídas ou canceladas ficam fechadas para edição.
        </EmptyState>
      </div>
    )
  }

  return <WorkOrderForm key={existing ? `${existing.id}:${existing.version}` : 'nova'} catalogs={catalogs} existing={existing} onReload={resource.reload} />
}

function WorkOrderForm({
  catalogs,
  existing,
  onReload,
}: {
  catalogs: Catalogs
  existing: WorkOrderDetail | null
  onReload: () => void
}) {
  const notify = useToast()
  const navigate = useNavigate()
  const online = useOnline()
  // Id gerado uma vez por formulário: se a rede cair depois do envio, tentar de novo não duplica a OS.
  const createId = useRef<string>(crypto.randomUUID())

  const [values, setValues] = useState<WorkOrderInput>(() =>
    existing
      ? {
          title: existing.title,
          description: existing.description,
          categoryId: existing.categoryId,
          sectorId: existing.sectorId,
          locationId: existing.locationId,
          locationDetail: existing.locationDetail ?? '',
          priority: existing.priority,
          requiresSafety: existing.requiresSafety,
        }
      : EMPTY,
  )
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [busy, setBusy] = useState(false)
  // P-09 pendente: o banco rejeita desmarcar a exigência de segurança de uma OS já marcada.
  const safetyLocked = existing?.requiresSafety === true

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
        await updateWorkOrder(existing.id, existing.version, values)
        notify('Alterações salvas.', 'success')
        navigate(`/os/${existing.code}`)
      } else {
        const created = await createWorkOrder(createId.current, values)
        notify(`${created.code} aberta e enviada ao setor.`, 'success')
        navigate(`/os/${created.code}`)
      }
    } catch (err) {
      // Mantém tudo o que foi digitado para tentar de novo.
      setConflict(isApiError(err, 'version_conflict'))
      setFormError(apiErrorMessage(err))
      setBusy(false)
    }
  }

  // Itens inativos não aparecem para novas escolhas, mas o valor atual de uma OS antiga continua visível.
  const activeOrCurrent = (list: CatalogItem[], current: string) => list.filter((item) => item.active || item.id === current)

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
            {formError}{' '}
            {conflict ? (
              <button type="button" className="btn btn--secondary" onClick={onReload}>
                Recarregar OS
              </button>
            ) : null}
          </p>
        ) : null}
        <label className="field">
          <span className="label">Título</span>
          <input
            className="input"
            autoComplete="off"
            maxLength={120}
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
            maxLength={4000}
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
              {activeOrCurrent(catalogs.sectors, values.sectorId).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.active ? s.name : `${s.name} (inativo)`}
                </option>
              ))}
            </select>
            {fieldError('sectorId')}
          </label>
          <label className="field">
            <span className="label">Categoria</span>
            <select className="select" value={values.categoryId} onChange={(e) => set('categoryId', e.target.value)} {...fieldProps('categoryId')}>
              <option value="">Escolha…</option>
              {activeOrCurrent(catalogs.categories, values.categoryId).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.active ? c.name : `${c.name} (inativa)`}
                </option>
              ))}
            </select>
            {fieldError('categoryId')}
          </label>
          <label className="field">
            <span className="label">Local</span>
            <select className="select" value={values.locationId} onChange={(e) => set('locationId', e.target.value)} {...fieldProps('locationId')}>
              <option value="">Escolha…</option>
              {activeOrCurrent(catalogs.locations, values.locationId).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.active ? l.name : `${l.name} (inativo)`}
                </option>
              ))}
            </select>
            {fieldError('locationId')}
          </label>
          <label className="field">
            <span className="label">Complemento do local (opcional)</span>
            <input
              className="input"
              autoComplete="off"
              maxLength={120}
              placeholder="Ex.: Sala 12, 2º andar…"
              value={values.locationDetail}
              onChange={(e) => set('locationDetail', e.target.value)}
              {...fieldProps('locationDetail')}
            />
            {fieldError('locationDetail')}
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
          <input
            type="checkbox"
            name="requiresSafety"
            checked={values.requiresSafety}
            disabled={safetyLocked}
            aria-describedby={safetyLocked ? 'safety-locked-hint' : undefined}
            onChange={(e) => set('requiresSafety', e.target.checked)}
          />
          <span>
            <strong>Exige registro de segurança</strong>
            <br />
            {safetyLocked ? (
              <span className="hint" id="safety-locked-hint">
                Esta OS já exige registro de segurança. A exigência não pode ser removida enquanto a regra do checklist (P-09) estiver
                pendente.
              </span>
            ) : (
              <span className="hint">Ao concluir, o executor informa riscos, precauções, EPI, isolamento e bloqueio.</span>
            )}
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
