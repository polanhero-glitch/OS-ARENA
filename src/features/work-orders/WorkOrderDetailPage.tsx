import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useProfile } from '../../app/auth'
import { useToast } from '../../app/toast'
import { useOnline } from '../../lib/hooks'
import { EVENT_LABEL, formatDateTime } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { EmptyState, ErrorState, PageHeader, PriorityLabel, Skeleton, StatusBadge, SubmitButton } from '../../components/ui'
import {
  apiErrorMessage,
  cancelWorkOrder,
  completeWorkOrder,
  fetchWorkOrderByCode,
  isStale,
  pauseWorkOrder,
  reopenWorkOrder,
  resumeWorkOrder,
  startWorkOrder,
  useResource,
  type WorkOrderDetail,
  type WorkOrderEvent,
} from './api'
import {
  CompletionsPanel,
  ExecutionPanel,
  MaterialsPanel,
  ParticipantsPanel,
  PhotosPanel,
  TextSheet,
} from './ExecutionPanels'

type SheetKind = 'cancel' | 'pause' | 'complete' | 'reopen' | null

/** Checklist de segurança (P-09) ainda não aprovado: a conclusão fica bloqueada no banco e aqui. */
const SAFETY_BLOCKED =
  'Esta OS exige checklist de segurança, que ainda está em definição (P-09). A conclusão fica bloqueada até a aprovação do checklist.'

const REASON_MIN = 3
const REASON_MAX = 500

function CancelSheet({
  open,
  wo,
  onClose,
  onDone,
}: {
  open: boolean
  wo: WorkOrderDetail
  onClose: () => void
  onDone: () => void
}) {
  const notify = useToast()
  const online = useOnline()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const close = () => {
    if (busy) return
    setReason('')
    setError('')
    onClose()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const text = reason.trim()
    if (text.length < REASON_MIN) {
      setError(`Informe a justificativa (mínimo de ${REASON_MIN} caracteres).`)
      return
    }
    setBusy(true)
    try {
      await cancelWorkOrder(wo.id, wo.version, text)
      notify('OS cancelada.', 'success')
      setReason('')
      onDone()
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
      if (isStale(err)) onDone()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} title="Cancelar OS" onClose={close}>
      <form className="form" onSubmit={submit} noValidate>
        <p className="muted">
          A {wo.code} será encerrada como cancelada e não poderá mais ser editada. Esta ação não pode ser desfeita.
        </p>
        <label className="field">
          <span className="label">Justificativa do cancelamento</span>
          <textarea
            className="textarea"
            name="justificativa"
            rows={3}
            maxLength={REASON_MAX}
            required
            value={reason}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'cancel-error' : undefined}
            onChange={(e) => {
              setReason(e.target.value)
              setError('')
            }}
          />
          {error ? (
            <span id="cancel-error" className="error-text">
              {error}
            </span>
          ) : null}
        </label>
        <div className="btn-row">
          <SubmitButton busy={busy} busyLabel="Cancelando…" disabled={!online} className="btn btn--danger">
            Cancelar OS
          </SubmitButton>
        </div>
      </form>
    </Sheet>
  )
}

function Timeline({ events, names }: { events: WorkOrderEvent[]; names: Record<string, string> }) {
  return (
    <section className="panel" aria-labelledby="hist-title">
      <h2 id="hist-title" className="panel__title">
        Histórico
      </h2>
      {events.length === 0 ? (
        <p className="muted">Nenhum evento registrado.</p>
      ) : (
        <ol className="timeline">
          {[...events].reverse().map((e) => (
            <li key={e.id}>
              <strong>
                {EVENT_LABEL[e.type]} · {(e.actorId && names[e.actorId]) || '—'}
              </strong>
              <time dateTime={e.createdAt}>{formatDateTime(e.createdAt)}</time>
              {e.note ? <span className="text-block">“{e.note}”</span> : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default function WorkOrderDetailPage() {
  const { code = '' } = useParams()
  const profile = useProfile()
  const online = useOnline()
  const notify = useToast()
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [acting, setActing] = useState(false)
  const res = useResource(`wo:${code}`, () => fetchWorkOrderByCode(code))
  const full = res.data && res.data.wo.code === code ? res.data : res.data === null ? null : undefined

  if (res.error && !full) {
    return (
      <div className="page">
        <PageHeader title={code || 'OS'} back={{ to: '/os', label: 'Ordens de serviço' }} />
        <ErrorState message={res.error} onRetry={res.reload} />
      </div>
    )
  }

  if (full === undefined) {
    return (
      <div className="page">
        <Skeleton height={220} />
        <Skeleton height={120} count={2} />
      </div>
    )
  }

  if (full === null) {
    return (
      <div className="page">
        <PageHeader title="OS não encontrada" back={{ to: '/os', label: 'Ordens de serviço' }} />
        <EmptyState
          icon="search"
          title={`Não encontramos a ${code || 'OS'}`}
          action={
            <Link className="btn btn--secondary" to="/os">
              Ver lista de OS
            </Link>
          }
        >
          Ela pode não existir ou pertencer a outro setor.
        </EmptyState>
      </div>
    )
  }

  const { wo, events, names, completions, participants, materials, photos } = full
  const manager = profile.role === 'gestor'
  const isFinal = wo.status === 'concluida' || wo.status === 'cancelada'
  const canManage = manager && !isFinal
  const working = wo.status === 'em_andamento' || wo.status === 'pausada'
  // Registros (participantes, materiais, fotos): nunca em cancelada; em concluída só gestor.
  const canRecord = wo.status !== 'cancelada' && (manager || wo.status !== 'concluida')

  /** Ação de transição sem texto (iniciar, retomar). */
  const quick = async (action: () => Promise<unknown>, done: string) => {
    setActing(true)
    try {
      await action()
      notify(done, 'success')
      res.reload()
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
      if (isStale(err)) res.reload()
    } finally {
      setActing(false)
    }
  }

  /** Ação de transição com texto (sheets). Retorna true quando terminou (sucesso ou tela desatualizada). */
  const withText = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action()
      notify(done, 'success')
      setSheet(null)
      res.reload()
      return true
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
      if (isStale(err)) {
        setSheet(null)
        res.reload()
        return true
      }
      return false
    }
  }

  const disabled = !online || acting
  const actions: ReactNode[] = []
  if (wo.status === 'aberta') {
    actions.push(
      <button key="start" type="button" className="btn btn--primary" disabled={disabled} aria-busy={acting}
        onClick={() => void quick(() => startWorkOrder(wo.id, wo.version), 'Execução iniciada.')}>
        Iniciar execução
      </button>,
    )
  }
  if (wo.status === 'em_andamento') {
    actions.push(
      <button key="pause" type="button" className="btn btn--secondary" disabled={disabled} onClick={() => setSheet('pause')}>
        Pausar
      </button>,
      <button key="complete" type="button" className="btn btn--primary" disabled={disabled} onClick={() => setSheet('complete')}>
        <Icon name="check" size={18} />
        Concluir
      </button>,
    )
  }
  if (wo.status === 'pausada') {
    actions.push(
      <button key="resume" type="button" className="btn btn--primary" disabled={disabled} aria-busy={acting}
        onClick={() => void quick(() => resumeWorkOrder(wo.id, wo.version), 'Execução retomada.')}>
        Retomar execução
      </button>,
    )
  }
  if (wo.status === 'concluida' && manager) {
    actions.push(
      <button key="reopen" type="button" className="btn btn--secondary" disabled={disabled} onClick={() => setSheet('reopen')}>
        <Icon name="refresh" size={18} />
        Reabrir OS
      </button>,
    )
  }

  return (
    <div className="page detail">
      <PageHeader
        title={<span className="visually-hidden">{wo.code}</span>}
        back={{ to: '/os', label: 'Ordens de serviço' }}
        actions={
          canManage ? (
            <Link className="btn btn--ghost btn--sm" to={`/os/${wo.code}/editar`}>
              <Icon name="edit" size={16} />
              Editar
            </Link>
          ) : null
        }
      />

      {res.error ? (
        <p className="banner banner--warn" role="alert">
          <Icon name="alert" />
          {res.error}
        </p>
      ) : null}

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
          {wo.requiresSafety && !isFinal ? (
            <p className="banner banner--warn">
              <Icon name="alert" />
              {SAFETY_BLOCKED}
            </p>
          ) : null}
          {wo.status === 'pausada' && wo.pauseReason ? (
            <p className="banner banner--info">
              <Icon name="clock" />
              <span>
                <strong>Motivo da pausa:</strong> <span className="text-block">{wo.pauseReason}</span>
              </span>
            </p>
          ) : null}
          {wo.reopenReason && wo.reopenedAt && wo.status !== 'concluida' ? (
            <p className="banner banner--info">
              <Icon name="refresh" />
              <span>
                <strong>Reaberta</strong> por {(wo.reopenedBy && names[wo.reopenedBy]) || '—'} em{' '}
                <time dateTime={wo.reopenedAt}>{formatDateTime(wo.reopenedAt)}</time>:{' '}
                <span className="text-block">{wo.reopenReason}</span>
              </span>
            </p>
          ) : null}
          {wo.status === 'cancelada' && wo.cancelReason ? (
            <p className="banner banner--info">
              <Icon name="alert" />
              <span>
                <strong>Motivo do cancelamento:</strong> <span className="text-block">{wo.cancelReason}</span>
              </span>
            </p>
          ) : null}
        </div>
        <dl className="ticket__stub">
          <div className="ticket__item">
            <dt>Setor</dt>
            <dd>{wo.sectorName}</dd>
          </div>
          <div className="ticket__item">
            <dt>Categoria</dt>
            <dd>{wo.categoryName}</dd>
          </div>
          <div className="ticket__item">
            <dt>Local</dt>
            <dd>
              {wo.locationName}
              {wo.locationDetail ? ` · ${wo.locationDetail}` : ''}
            </dd>
          </div>
          <div className="ticket__item">
            <dt>Aberta por</dt>
            <dd>{names[wo.createdBy] ?? '—'}</dd>
          </div>
          <div className="ticket__item">
            <dt>Abertura</dt>
            <dd>
              <time dateTime={wo.createdAt}>{formatDateTime(wo.createdAt)}</time>
            </dd>
          </div>
          {wo.status === 'cancelada' && wo.canceledAt ? (
            <>
              <div className="ticket__item">
                <dt>Cancelada por</dt>
                <dd>{(wo.canceledBy && names[wo.canceledBy]) || '—'}</dd>
              </div>
              <div className="ticket__item">
                <dt>Cancelamento</dt>
                <dd>
                  <time dateTime={wo.canceledAt}>{formatDateTime(wo.canceledAt)}</time>
                </dd>
              </div>
            </>
          ) : null}
        </dl>
      </article>

      <div className="detail__cols">
        <div className="detail__col">
          <ExecutionPanel
            key={`${wo.id}:${wo.version}`}
            wo={wo}
            editable={working}
            onSaved={res.reload}
            onStale={res.reload}
          />
          <CompletionsPanel completions={completions} names={names} />
          <PhotosPanel
            wo={wo}
            photos={photos}
            names={names}
            userId={profile.id}
            manager={manager}
            canUpload={canRecord}
            canRemoveOwn={!isFinal}
            onChanged={res.reload}
          />
          <MaterialsPanel wo={wo} materials={materials} names={names} canAdd={canRecord} onChanged={res.reload} />
        </div>
        <div className="detail__col">
          <ParticipantsPanel
            wo={wo}
            participants={participants}
            names={names}
            canAdd={canRecord}
            onChanged={res.reload}
          />
          <Timeline events={events} names={names} />
          {canManage ? (
            <button type="button" className="btn btn--danger-outline" disabled={!online} onClick={() => setSheet('cancel')}>
              Cancelar OS
            </button>
          ) : null}
        </div>
      </div>

      {actions.length > 0 ? (
        <>
          <div className="action-bar-spacer" aria-hidden="true" />
          <div className="action-bar" role="group" aria-label="Ações da OS">
            {actions}
          </div>
        </>
      ) : null}

      {canManage ? (
        <CancelSheet
          open={sheet === 'cancel'}
          wo={wo}
          onClose={() => setSheet(null)}
          onDone={() => {
            setSheet(null)
            res.reload()
          }}
        />
      ) : null}
      <TextSheet
        open={sheet === 'pause'}
        title="Pausar execução"
        intro={`A ${wo.code} fica pausada até alguém retomar.`}
        label="Motivo da pausa"
        min={0}
        max={REASON_MAX}
        optional
        submitLabel="Pausar"
        busyLabel="Pausando…"
        onClose={() => setSheet(null)}
        onSubmit={(text) => withText(() => pauseWorkOrder(wo.id, wo.version, text), 'Execução pausada.')}
      />
      <TextSheet
        open={sheet === 'complete'}
        title="Concluir OS"
        intro="O relatório de conclusão fica registrado e não pode ser editado depois."
        label="Relatório de conclusão"
        min={10}
        max={4000}
        submitLabel="Concluir OS"
        busyLabel="Concluindo…"
        blocked={wo.requiresSafety ? SAFETY_BLOCKED : undefined}
        onClose={() => setSheet(null)}
        onSubmit={(text) => withText(() => completeWorkOrder(wo.id, wo.version, text), 'OS concluída.')}
      />
      {manager ? (
        <TextSheet
          open={sheet === 'reopen'}
          title="Reabrir OS"
          intro={`A ${wo.code} volta para em andamento. O relatório anterior é mantido no histórico.`}
          label="Motivo da reabertura"
          min={REASON_MIN}
          max={REASON_MAX}
          submitLabel="Reabrir OS"
          busyLabel="Reabrindo…"
          onClose={() => setSheet(null)}
          onSubmit={(text) => withText(() => reopenWorkOrder(wo.id, wo.version, text), 'OS reaberta.')}
        />
      ) : null}
    </div>
  )
}
