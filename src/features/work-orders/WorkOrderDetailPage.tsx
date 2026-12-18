import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import type { Safety, SafetyAnswer, User, WorkOrder } from '../../types/domain'
import { MAX_PHOTOS, errorMessage, useCurrentUser, useDemo } from '../../app/demo-store'
import { useLookup } from '../../app/use-lookup'
import { useToast } from '../../app/toast'
import { useOnline, useSimulatedLoad } from '../../lib/hooks'
import { EVENT_LABEL, formatDateTime, formatNumber } from '../../lib/format'
import { MIN_SUMMARY, canExecute, canRun, canView, isManager, type WoAction } from '../../lib/permissions'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { Avatar, EmptyState, PageHeader, PriorityLabel, Skeleton, StatusBadge, SubmitButton } from '../../components/ui'

type NoteAction = 'pausar' | 'cancelar' | 'reabrir'

const NOTE_SHEET: Record<NoteAction, { title: string; label: string; required: boolean; confirm: string; danger: boolean }> = {
  pausar: { title: 'Pausar OS', label: 'Motivo da pausa (opcional)', required: false, confirm: 'Pausar', danger: false },
  cancelar: { title: 'Cancelar OS', label: 'Justificativa do cancelamento', required: true, confirm: 'Cancelar OS', danger: true },
  reabrir: { title: 'Reabrir OS', label: 'Motivo da reabertura', required: true, confirm: 'Reabrir', danger: false },
}

function useRunner() {
  const notify = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const run = async (key: string, task: () => Promise<unknown>, success: string) => {
    setBusy(key)
    try {
      await task()
      notify(success, 'success')
      return true
    } catch (err) {
      notify(errorMessage(err), 'error')
      return false
    } finally {
      setBusy(null)
    }
  }
  return { busy, run }
}

function NoteSheet({
  action,
  onClose,
  onConfirm,
  busy,
}: {
  action: NoteAction | null
  onClose: () => void
  onConfirm: (note: string) => void
  busy: boolean
}) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const cfg = action ? NOTE_SHEET[action] : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (cfg?.required && note.trim().length === 0) {
      setError('Preencha este campo para continuar.')
      return
    }
    onConfirm(note)
  }

  return (
    <Sheet
      open={action !== null}
      title={cfg?.title ?? ''}
      onClose={() => {
        setNote('')
        setError('')
        onClose()
      }}
    >
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span className="label">{cfg?.label}</span>
          <textarea
            className="textarea"
            name="nota"
            rows={3}
            value={note}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'note-error' : undefined}
            onChange={(e) => {
              setNote(e.target.value)
              setError('')
            }}
          />
          {error ? (
            <span id="note-error" className="error-text">
              {error}
            </span>
          ) : null}
        </label>
        <div className="btn-row">
          <SubmitButton busy={busy} className={cfg?.danger ? 'btn btn--danger' : 'btn btn--primary'}>
            {cfg?.confirm}
          </SubmitButton>
        </div>
      </form>
    </Sheet>
  )
}

const SAFETY_ITEMS: { key: 'epi' | 'area' | 'loto'; label: string }[] = [
  { key: 'epi', label: 'EPI adequado utilizado' },
  { key: 'area', label: 'Área isolada e sinalizada' },
  { key: 'loto', label: 'Bloqueio de energia (LOTO) aplicado' },
]

function ConcludeSheet({
  wo,
  open,
  onClose,
  onConfirm,
  busy,
}: {
  wo: WorkOrder
  open: boolean
  onClose: () => void
  onConfirm: (summary: string, safety: Safety | undefined) => void
  busy: boolean
}) {
  const [summary, setSummary] = useState(wo.executionSummary)
  const [safety, setSafety] = useState<Safety>(wo.safety)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const setAnswer = (key: 'epi' | 'area' | 'loto', value: SafetyAnswer) => setSafety((s) => ({ ...s, [key]: value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (summary.trim().length < MIN_SUMMARY) next.summary = `Descreva o que foi feito (mínimo de ${MIN_SUMMARY} caracteres).`
    if (wo.requiresSafety) {
      if (!safety.risks.trim()) next.risks = 'Informe os riscos identificados.'
      if (!safety.precautions.trim()) next.precautions = 'Informe as precauções tomadas.'
      for (const item of SAFETY_ITEMS) if (!safety[item.key]) next[item.key] = 'Escolha uma opção.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) {
      const first = Object.keys(next)[0]
      document.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
      return
    }
    onConfirm(summary, wo.requiresSafety ? safety : undefined)
  }

  return (
    <Sheet open={open} title="Concluir OS" onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span className="label">Descrição do serviço executado</span>
          <textarea
            className="textarea"
            name="resumo"
            data-field="summary"
            rows={4}
            value={summary}
            aria-invalid={Boolean(errors.summary)}
            aria-describedby="summary-hint"
            onChange={(e) => setSummary(e.target.value)}
          />
          <span id="summary-hint" className={errors.summary ? 'error-text' : 'hint'}>
            {errors.summary ?? `Obrigatório. ${summary.trim().length}/${MIN_SUMMARY} caracteres mínimos.`}
          </span>
        </label>
        {wo.requiresSafety ? (
          <>
            <p className="banner banner--warn">
              <Icon name="alert" />
              Esta OS exige registro de segurança.
            </p>
            <label className="field">
              <span className="label">Riscos identificados</span>
              <textarea
                className="textarea"
                name="riscos"
                data-field="risks"
                rows={2}
                value={safety.risks}
                aria-invalid={Boolean(errors.risks)}
                onChange={(e) => setSafety((s) => ({ ...s, risks: e.target.value }))}
              />
              {errors.risks ? <span className="error-text">{errors.risks}</span> : null}
            </label>
            <label className="field">
              <span className="label">Precauções tomadas</span>
              <textarea
                className="textarea"
                name="precaucoes"
                data-field="precautions"
                rows={2}
                value={safety.precautions}
                aria-invalid={Boolean(errors.precautions)}
                onChange={(e) => setSafety((s) => ({ ...s, precautions: e.target.value }))}
              />
              {errors.precautions ? <span className="error-text">{errors.precautions}</span> : null}
            </label>
            {SAFETY_ITEMS.map((item) => (
              <fieldset key={item.key} className="segmented">
                <legend>{item.label}</legend>
                {(['sim', 'nao_se_aplica'] as const).map((value, i) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={item.key}
                      data-field={i === 0 ? item.key : undefined}
                      checked={safety[item.key] === value}
                      onChange={() => setAnswer(item.key, value)}
                    />
                    <span>{value === 'sim' ? 'Sim' : 'Não se aplica'}</span>
                  </label>
                ))}
                {errors[item.key] ? <span className="error-text">{errors[item.key]}</span> : null}
              </fieldset>
            ))}
          </>
        ) : null}
        <p className="hint">A OS será concluída direto, sem aprovação do gestor.</p>
        <div className="btn-row">
          <SubmitButton busy={busy}>Concluir OS</SubmitButton>
        </div>
      </form>
    </Sheet>
  )
}

function ExecutionPanel({ wo, editable }: { wo: WorkOrder; editable: boolean }) {
  const { actions } = useDemo()
  const { busy, run } = useRunner()
  const [diagnosis, setDiagnosis] = useState(wo.diagnosis)
  const [notes, setNotes] = useState(wo.notes)
  const dirty = diagnosis !== wo.diagnosis || notes !== wo.notes

  if (!editable) {
    return (
      <section className="panel" aria-labelledby="exec-title">
        <h2 id="exec-title" className="panel__title">
          Execução
        </h2>
        <dl className="rows">
          <div className="row">
            <div className="row__main">
              <dt className="muted">Diagnóstico</dt>
              <dd className="text-block">{wo.diagnosis || '—'}</dd>
            </div>
          </div>
          <div className="row">
            <div className="row__main">
              <dt className="muted">Observações</dt>
              <dd className="text-block">{wo.notes || '—'}</dd>
            </div>
          </div>
          {wo.executionSummary ? (
            <div className="row">
              <div className="row__main">
                <dt className="muted">Serviço executado</dt>
                <dd className="text-block">{wo.executionSummary}</dd>
              </div>
            </div>
          ) : null}
        </dl>
      </section>
    )
  }

  return (
    <section className="panel" aria-labelledby="exec-title">
      <h2 id="exec-title" className="panel__title">
        Execução
      </h2>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          void run('save', () => actions.saveExecution(wo.id, { diagnosis, notes }), 'Execução salva.')
        }}
      >
        <label className="field">
          <span className="label">Diagnóstico</span>
          <textarea className="textarea" name="diagnostico" rows={3} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">Observações</span>
          <textarea className="textarea" name="observacoes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <div className="btn-row">
          <SubmitButton busy={busy === 'save'} className="btn btn--secondary" disabled={!dirty}>
            Salvar execução
          </SubmitButton>
        </div>
      </form>
    </section>
  )
}

function MaterialsPanel({ wo, editable }: { wo: WorkOrder; editable: boolean }) {
  const { actions } = useDemo()
  const lookup = useLookup()
  const { busy, run } = useRunner()
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState('un')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const qty = Number(quantity.replace(',', '.'))
    if (!description.trim() || !(qty > 0)) {
      setError('Informe a descrição e uma quantidade maior que zero.')
      return
    }
    setError('')
    const ok = await run('add', () => actions.addMaterial(wo.id, { description: description.trim(), quantity: qty, unit }), 'Material registrado.')
    if (ok) {
      setDescription('')
      setQuantity('1')
    }
  }

  return (
    <section className="panel" aria-labelledby="mat-title">
      <h2 id="mat-title" className="panel__title">
        Materiais usados
      </h2>
      {wo.materials.length === 0 ? (
        <p className="muted">Nenhum material registrado.</p>
      ) : (
        <ul className="rows">
          {wo.materials.map((m) => (
            <li key={m.id} className="row">
              <div className="row__main">
                <strong>{m.description}</strong>
                <span className="muted">
                  <span className="num">
                    {formatNumber(m.quantity)} {m.unit}
                  </span>{' '}
                  · {lookup.user(m.addedBy)}
                </span>
              </div>
              {editable ? (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remover ${m.description}`}
                  disabled={busy !== null}
                  onClick={() => void run(m.id, () => actions.removeMaterial(wo.id, m.id), 'Material removido.')}
                >
                  <Icon name="trash" size={18} />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {editable ? (
        <form className="form" onSubmit={submit} noValidate>
          <label className="field">
            <span className="label">Material</span>
            <input
              className="input"
              name="material"
              autoComplete="off"
              placeholder="Ex.: Disjuntor 20 A…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div className="form-grid form-grid--2">
            <label className="field">
              <span className="label">Quantidade</span>
              <input
                className="input num"
                name="quantidade"
                inputMode="decimal"
                autoComplete="off"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="label">Unidade</span>
              <select className="select" name="unidade" value={unit} onChange={(e) => setUnit(e.target.value)}>
                {['un', 'm', 'kg', 'L', 'cx', 'par'].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
          {error ? <p className="error-text">{error}</p> : null}
          <div className="btn-row">
            <SubmitButton busy={busy === 'add'} className="btn btn--secondary" busyLabel="Adicionando…">
              <Icon name="plus" size={18} />
              Adicionar material
            </SubmitButton>
          </div>
        </form>
      ) : null}
    </section>
  )
}

function PhotosPanel({ wo, editable }: { wo: WorkOrder; editable: boolean }) {
  const { actions } = useDemo()
  const { busy, run } = useRunner()
  const full = wo.photos.length >= MAX_PHOTOS

  return (
    <section className="panel" aria-labelledby="photo-title">
      <div className="panel__head">
        <h2 id="photo-title" className="panel__title">
          Fotos
        </h2>
        <span className="muted num">
          {wo.photos.length}/{MAX_PHOTOS}
        </span>
      </div>
      <p className="hint">Protótipo: as fotos ficam só neste navegador, não são enviadas e somem ao recarregar.</p>
      {wo.photos.length > 0 ? (
        <ul className="photos">
          {wo.photos.map((p, i) => (
            <li key={p.id} className="photo">
              <img src={p.url} alt={`Foto ${i + 1} da ${wo.code}`} width={96} height={96} loading="lazy" />
              {editable ? (
                <button
                  type="button"
                  aria-label={`Remover foto ${i + 1}`}
                  disabled={busy !== null}
                  onClick={() => void run(p.id, () => actions.removePhoto(wo.id, p.id), 'Foto removida.')}
                >
                  <Icon name="x" size={16} />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {editable ? (
        <label className="btn btn--secondary" aria-disabled={full || busy !== null}>
          <Icon name="camera" size={18} />
          {busy === 'upload' ? 'Adicionando…' : full ? 'Limite de fotos atingido' : 'Adicionar fotos'}
          <input
            className="visually-hidden"
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            disabled={full || busy !== null}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (files.length > 0) void run('upload', () => actions.addPhotos(wo.id, files), 'Fotos adicionadas.')
            }}
          />
        </label>
      ) : null}
    </section>
  )
}

function PeoplePanel({ wo, user, editable }: { wo: WorkOrder; user: User; editable: boolean }) {
  const { state, actions } = useDemo()
  const lookup = useLookup()
  const { busy, run } = useRunner()
  const [pick, setPick] = useState('')
  const candidates = state.users.filter(
    (u) => u.active && u.role === 'funcionario' && u.sectorId === wo.sectorId && !wo.participantIds.includes(u.id),
  )

  return (
    <section className="panel" aria-labelledby="people-title">
      <h2 id="people-title" className="panel__title">
        Participantes
      </h2>
      {wo.participantIds.length === 0 ? (
        <p className="muted">Ninguém executou esta OS ainda.</p>
      ) : (
        <ul className="people">
          {wo.participantIds.map((id) => (
            <li key={id} className="person">
              <Avatar name={lookup.user(id)} />
              {lookup.user(id)}
              {id === user.id ? <span className="muted">(você)</span> : null}
            </li>
          ))}
        </ul>
      )}
      {editable && candidates.length > 0 ? (
        <form
          className="filters-row"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!pick) return
            if (await run('add', () => actions.addParticipant(wo.id, pick), 'Colega adicionado.')) setPick('')
          }}
        >
          <label className="field">
            <span className="label">Adicionar colega do setor</span>
            <select className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Escolha…</option>
              {candidates.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <SubmitButton busy={busy === 'add'} className="btn btn--secondary" disabled={!pick} busyLabel="Adicionando…">
            Adicionar
          </SubmitButton>
        </form>
      ) : null}
    </section>
  )
}

function Timeline({ wo }: { wo: WorkOrder }) {
  const lookup = useLookup()
  return (
    <section className="panel" aria-labelledby="hist-title">
      <h2 id="hist-title" className="panel__title">
        Histórico
      </h2>
      <ol className="timeline">
        {[...wo.events].reverse().map((e) => (
          <li key={e.id}>
            <strong>
              {EVENT_LABEL[e.type]} · {lookup.user(e.by)}
            </strong>
            <time dateTime={e.at}>{formatDateTime(e.at)}</time>
            {e.note ? <span className="text-block">“{e.note}”</span> : null}
          </li>
        ))}
      </ol>
    </section>
  )
}

const ACTION_LABEL: Record<WoAction, string> = {
  iniciar: 'Iniciar',
  pausar: 'Pausar',
  retomar: 'Retomar',
  concluir: 'Concluir',
  cancelar: 'Cancelar OS',
  reabrir: 'Reabrir',
}

const SUCCESS: Record<WoAction, string> = {
  iniciar: 'OS iniciada.',
  pausar: 'OS pausada.',
  retomar: 'OS retomada.',
  concluir: 'OS concluída.',
  cancelar: 'OS cancelada.',
  reabrir: 'OS reaberta.',
}

export default function WorkOrderDetailPage() {
  const { code } = useParams()
  const user = useCurrentUser()
  const { state, actions } = useDemo()
  const lookup = useLookup()
  const online = useOnline()
  const ready = useSimulatedLoad()
  const { busy, run } = useRunner()
  const [noteAction, setNoteAction] = useState<NoteAction | null>(null)
  const [concluding, setConcluding] = useState(false)

  const wo = state.workOrders.find((w) => w.code === code)

  if (!ready) {
    return (
      <div className="page">
        <Skeleton height={220} />
        <Skeleton height={120} count={2} />
      </div>
    )
  }

  if (!wo || !canView(user, wo)) {
    return (
      <div className="page">
        <PageHeader title="OS não encontrada" back={{ to: '/os', label: 'Ordens de serviço' }} />
        <EmptyState icon="search" title={`Não encontramos a ${code ?? 'OS'}`} action={<Link className="btn btn--secondary" to="/os">Ver lista de OS</Link>}>
          Ela pode não existir ou pertencer a outro setor.
        </EmptyState>
      </div>
    )
  }

  const editable = canExecute(user, wo) && wo.status !== 'aberta' && online
  const can = (a: WoAction) => canRun(user, wo, a)
  const primary = (['iniciar', 'retomar', 'concluir', 'reabrir'] as const).filter(can)
  const secondary = (['pausar'] as const).filter(can)

  const runAction = (action: WoAction, input: { note?: string; summary?: string; safety?: Safety } = {}) =>
    run(action, () => actions.transition(wo.id, action, input), SUCCESS[action])

  const onAction = (action: WoAction) => {
    if (action === 'concluir') setConcluding(true)
    else if (action === 'pausar' || action === 'cancelar' || action === 'reabrir') setNoteAction(action)
    else void runAction(action)
  }

  const hasActions = primary.length + secondary.length > 0

  return (
    <div className="page detail">
      <PageHeader
        title={<span className="visually-hidden">{wo.code}</span>}
        back={{ to: '/os', label: 'Ordens de serviço' }}
        actions={
          isManager(user) && (wo.status === 'aberta' || wo.status === 'em_andamento' || wo.status === 'pausada') ? (
            <Link className="btn btn--ghost btn--sm" to={`/os/${wo.code}/editar`}>
              <Icon name="edit" size={16} />
              Editar
            </Link>
          ) : null
        }
      />

      <article className={`ticket ticket--${wo.status}`} aria-label={`Ordem de serviço ${wo.code}`}>
        <div className="ticket__main">
          <div className="btn-row">
            <StatusBadge status={wo.status} />
            <PriorityLabel priority={wo.priority} />
          </div>
          <p className="ticket__code" aria-hidden="true">
            {wo.code}
          </p>
          <h2 className="ticket__title">{wo.title}</h2>
          <p className="text-block">{wo.description}</p>
          {wo.requiresSafety ? (
            <p className="banner banner--warn">
              <Icon name="alert" />
              Exige registro de segurança ao concluir.
            </p>
          ) : null}
        </div>
        <dl className="ticket__stub">
          <div className="ticket__item">
            <dt>Setor</dt>
            <dd>{lookup.sector(wo.sectorId)}</dd>
          </div>
          <div className="ticket__item">
            <dt>Categoria</dt>
            <dd>{lookup.category(wo.categoryId)}</dd>
          </div>
          <div className="ticket__item">
            <dt>Local</dt>
            <dd>
              {lookup.location(wo.locationId)}
              {wo.locationDetail ? ` · ${wo.locationDetail}` : ''}
            </dd>
          </div>
          <div className="ticket__item">
            <dt>Aberta por</dt>
            <dd>{lookup.user(wo.createdBy)}</dd>
          </div>
          <div className="ticket__item">
            <dt>Abertura</dt>
            <dd>
              <time dateTime={wo.createdAt}>{formatDateTime(wo.createdAt)}</time>
            </dd>
          </div>
        </dl>
      </article>

      {wo.status === 'aberta' && canExecute(user, wo) ? (
        <p className="banner banner--info">
          <Icon name="wrench" />
          Inicie a OS para registrar diagnóstico, materiais e fotos.
        </p>
      ) : null}

      {hasActions ? (
        <div className="action-bar" role="group" aria-label="Ações da OS">
          {secondary.map((a) => (
            <button key={a} type="button" className="btn btn--secondary" disabled={!online || busy !== null} onClick={() => onAction(a)}>
              {ACTION_LABEL[a]}
            </button>
          ))}
          {primary.map((a) => (
            <SubmitButton key={a} type="button" busy={busy === a} busyLabel="Salvando…" disabled={!online || busy !== null} onClick={() => onAction(a)}>
              {ACTION_LABEL[a]}
            </SubmitButton>
          ))}
        </div>
      ) : null}

      <div className="detail__cols">
        <div className="detail__col">
          <ExecutionPanel key={wo.id} wo={wo} editable={editable} />
          <MaterialsPanel wo={wo} editable={editable} />
          <PhotosPanel wo={wo} editable={editable} />
        </div>
        <div className="detail__col">
          <PeoplePanel wo={wo} user={user} editable={editable} />
          <Timeline wo={wo} />
          {can('cancelar') ? (
            <button type="button" className="btn btn--danger-outline" disabled={!online || busy !== null} onClick={() => onAction('cancelar')}>
              Cancelar OS
            </button>
          ) : null}
        </div>
      </div>

      {hasActions ? <div className="action-bar-spacer" aria-hidden="true" /> : null}

      <NoteSheet
        action={noteAction}
        busy={noteAction !== null && busy === noteAction}
        onClose={() => setNoteAction(null)}
        onConfirm={async (note) => {
          if (noteAction && (await runAction(noteAction, { note }))) setNoteAction(null)
        }}
      />
      {concluding ? (
        <ConcludeSheet
          wo={wo}
          open
          busy={busy === 'concluir'}
          onClose={() => setConcluding(false)}
          onConfirm={async (summary, safety) => {
            if (await runAction('concluir', { summary, safety })) setConcluding(false)
          }}
        />
      ) : null}
    </div>
  )
}
