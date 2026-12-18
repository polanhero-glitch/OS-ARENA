// Painéis de execução da OS (Etapa 5). A interface só reflete as regras; quem decide é o banco
// (RPCs + RLS + políticas do Storage). Tudo é online: sem fila offline e sem cache de fotos.
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useToast } from '../../app/toast'
import { useOnline } from '../../lib/hooks'
import { formatDateTime, formatNumber } from '../../lib/format'
import { Avatar } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { SubmitButton } from '../../components/ui'
import {
  PHOTO_MAX_COUNT,
  PHOTO_TYPES,
  addMaterial,
  addParticipant,
  apiErrorMessage,
  fetchParticipantCandidates,
  isApiError,
  isStale,
  removePhoto,
  saveExecution,
  signPhotoUrls,
  uploadPhoto,
  useResource,
  type Completion,
  type MaterialEntry,
  type Participant,
  type PhotoEntry,
  type WorkOrderDetail,
} from './api'

type Names = Record<string, string>

// ---------------------------------------------------------------------------
// Sheet genérico de texto (pausar, concluir, reabrir, cancelar)
// ---------------------------------------------------------------------------

export function TextSheet({
  open,
  title,
  intro,
  label,
  min,
  max,
  optional = false,
  submitLabel,
  busyLabel,
  danger = false,
  blocked,
  onClose,
  onSubmit,
}: {
  open: boolean
  title: string
  intro: string
  label: string
  min: number
  max: number
  optional?: boolean
  submitLabel: string
  busyLabel: string
  danger?: boolean
  /** Quando presente, o envio fica bloqueado e a mensagem é exibida. */
  blocked?: string
  onClose: () => void
  /** Retorna true quando a ação terminou (fecha o sheet). */
  onSubmit: (text: string) => Promise<boolean>
}) {
  const online = useOnline()
  const errorId = useId()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const length = text.trim().length

  const close = () => {
    if (busy) return
    setText('')
    setError('')
    onClose()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (blocked) return
    if (!(optional && length === 0) && length < min) {
      setError(`Mínimo de ${min} caracteres.`)
      return
    }
    setBusy(true)
    try {
      if (await onSubmit(text.trim())) {
        setText('')
        setError('')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} title={title} onClose={close}>
      <form className="form" onSubmit={submit} noValidate>
        <p className="muted">{intro}</p>
        {blocked ? (
          <p className="banner banner--warn" role="alert">
            <Icon name="alert" />
            {blocked}
          </p>
        ) : null}
        <label className="field">
          <span className="label">
            {label}
            {optional ? ' (opcional)' : ''}
          </span>
          <textarea
            className="textarea"
            rows={4}
            maxLength={max}
            required={!optional}
            disabled={Boolean(blocked)}
            value={text}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              setText(e.target.value)
              setError('')
            }}
          />
          <span className="hint">
            {length}/{max}
            {optional ? '' : ` · mínimo ${min}`}
          </span>
          {error ? (
            <span id={errorId} className="error-text">
              {error}
            </span>
          ) : null}
        </label>
        <div className="btn-row">
          <SubmitButton
            busy={busy}
            busyLabel={busyLabel}
            disabled={!online || Boolean(blocked)}
            className={danger ? 'btn btn--danger' : 'btn btn--primary'}
          >
            {submitLabel}
          </SubmitButton>
        </div>
      </form>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Diagnóstico e observações
// ---------------------------------------------------------------------------

const EXEC_MAX = 4000

export function ExecutionPanel({
  wo,
  editable,
  onSaved,
  onStale,
}: {
  wo: WorkOrderDetail
  editable: boolean
  onSaved: () => void
  onStale: () => void
}) {
  const notify = useToast()
  const online = useOnline()
  const [diagnosis, setDiagnosis] = useState(wo.diagnosis ?? '')
  const [observations, setObservations] = useState(wo.observations ?? '')
  const [busy, setBusy] = useState(false)
  const dirty = diagnosis.trim() !== (wo.diagnosis ?? '') || observations.trim() !== (wo.observations ?? '')

  if (!editable) {
    if (!wo.diagnosis && !wo.observations) return null
    return (
      <section className="panel" aria-labelledby="exec-title">
        <h2 id="exec-title" className="panel__title">
          Execução
        </h2>
        {wo.diagnosis ? (
          <div>
            <p className="label">Diagnóstico</p>
            <p className="text-block">{wo.diagnosis}</p>
          </div>
        ) : null}
        {wo.observations ? (
          <div>
            <p className="label">Observações</p>
            <p className="text-block">{wo.observations}</p>
          </div>
        ) : null}
      </section>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await saveExecution(wo.id, wo.version, diagnosis, observations)
      notify('Execução salva.', 'success')
      onSaved()
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
      if (isStale(err)) onStale()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel" aria-labelledby="exec-title">
      <h2 id="exec-title" className="panel__title">
        Execução
      </h2>
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span className="label">Diagnóstico</span>
          <textarea
            className="textarea"
            name="diagnostico"
            rows={3}
            maxLength={EXEC_MAX}
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="label">Observações</span>
          <textarea
            className="textarea"
            name="observacoes"
            rows={3}
            maxLength={EXEC_MAX}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
          />
        </label>
        <div className="btn-row">
          <SubmitButton busy={busy} disabled={!online || !dirty} className="btn btn--secondary">
            Salvar execução
          </SubmitButton>
        </div>
      </form>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Relatórios de conclusão (um por ciclo; imutáveis)
// ---------------------------------------------------------------------------

export function CompletionsPanel({ completions, names }: { completions: Completion[]; names: Names }) {
  if (completions.length === 0) return null
  return (
    <section className="panel" aria-labelledby="reports-title">
      <h2 id="reports-title" className="panel__title">
        {completions.length > 1 ? 'Relatórios de conclusão' : 'Relatório de conclusão'}
      </h2>
      <ol className="rows">
        {completions.map((c) => (
          <li key={c.id} className="row">
            <div className="row__main">
              <small>
                {completions.length > 1 ? `Ciclo ${c.cycle} · ` : ''}
                {names[c.completedBy] ?? '—'} · <time dateTime={c.completedAt}>{formatDateTime(c.completedAt)}</time>
              </small>
              <span className="text-block">{c.summary}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Participantes
// ---------------------------------------------------------------------------

export function ParticipantsPanel({
  wo,
  participants,
  names,
  canAdd,
  onChanged,
}: {
  wo: WorkOrderDetail
  participants: Participant[]
  names: Names
  canAdd: boolean
  onChanged: () => void
}) {
  const notify = useToast()
  const online = useOnline()
  const [adding, setAdding] = useState(false)
  const [userId, setUserId] = useState('')
  const [busy, setBusy] = useState(false)
  const candidates = useResource(`candidates:${wo.id}:${participants.length}:${adding}`, () =>
    adding ? fetchParticipantCandidates(wo.id) : Promise.resolve([]),
  )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!userId) return
    setBusy(true)
    try {
      await addParticipant(wo.id, userId)
      notify('Participante adicionado.', 'success')
      setUserId('')
      setAdding(false)
      onChanged()
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
      if (isStale(err) || isApiError(err, 'participant_exists')) onChanged()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel" aria-labelledby="people-title">
      <div className="panel__head">
        <h2 id="people-title" className="panel__title">
          Participantes
        </h2>
        {canAdd && !adding ? (
          <button type="button" className="btn btn--ghost btn--sm" disabled={!online} onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} />
            Adicionar
          </button>
        ) : null}
      </div>
      {participants.length === 0 ? (
        <p className="muted">Ninguém participou ainda. Quem iniciar, pausar, registrar ou concluir entra automaticamente.</p>
      ) : (
        <ul className="people">
          {participants.map((p) => {
            const name = names[p.userId] ?? '—'
            return (
              <li key={p.userId} className="person" title={p.origin === 'manual' ? `Adicionado por ${names[p.addedBy] ?? '—'}` : undefined}>
                <Avatar name={name} />
                {name}
                {p.origin === 'manual' ? <span className="muted"> · manual</span> : null}
              </li>
            )
          })}
        </ul>
      )}
      {adding ? (
        <form className="form" onSubmit={submit} noValidate>
          <label className="field">
            <span className="label">Funcionário do setor {wo.sectorName}</span>
            <select
              className="input"
              value={userId}
              disabled={candidates.loading}
              onChange={(e) => setUserId(e.target.value)}
            >
              <option value="">{candidates.loading ? 'Carregando…' : 'Selecione'}</option>
              {(candidates.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
            </select>
            {candidates.error ? <span className="error-text">{candidates.error}</span> : null}
            {!candidates.loading && !candidates.error && candidates.data?.length === 0 ? (
              <span className="hint">Todos os funcionários ativos do setor já participam.</span>
            ) : null}
          </label>
          <div className="btn-row">
            <SubmitButton busy={busy} disabled={!online || !userId} busyLabel="Adicionando…">
              Adicionar participante
            </SubmitButton>
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setAdding(false)}>
              Cancelar
            </button>
          </div>
        </form>
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Materiais (registro informativo; sem estoque)
// ---------------------------------------------------------------------------

function parseQuantity(raw: string) {
  const value = Number(raw.trim().replace(/\./g, '').replace(',', '.'))
  if (!Number.isFinite(value) || value <= 0 || value > 999999) return null
  return Math.round(value * 1000) / 1000
}

export function MaterialsPanel({
  wo,
  materials,
  names,
  canAdd,
  onChanged,
}: {
  wo: WorkOrderDetail
  materials: MaterialEntry[]
  names: Names
  canAdd: boolean
  onChanged: () => void
}) {
  const notify = useToast()
  const online = useOnline()
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('un')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!canAdd && materials.length === 0) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const qty = parseQuantity(quantity)
    if (description.trim().length < 2 || !unit.trim()) {
      setError('Informe descrição (mínimo de 2 caracteres) e unidade.')
      return
    }
    if (qty === null) {
      setError('Quantidade deve ser maior que zero e no máximo 999.999.')
      return
    }
    setBusy(true)
    try {
      await addMaterial(wo.id, description, unit, qty)
      notify('Material registrado.', 'success')
      setDescription('')
      setQuantity('')
      setError('')
      onChanged()
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
      if (isStale(err)) onChanged()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel" aria-labelledby="materials-title">
      <h2 id="materials-title" className="panel__title">
        Materiais
      </h2>
      {materials.length === 0 ? (
        <p className="muted">Nenhum material registrado.</p>
      ) : (
        <ul className="rows">
          {materials.map((m) => (
            <li key={m.id} className="row">
              <div className="row__main">
                <strong>{m.description}</strong>
                <small>
                  {names[m.createdBy] ?? '—'} · <time dateTime={m.createdAt}>{formatDateTime(m.createdAt)}</time>
                </small>
              </div>
              <span className="num">
                {formatNumber(m.quantity)} {m.unit}
              </span>
            </li>
          ))}
        </ul>
      )}
      {canAdd ? (
        <form className="form" onSubmit={submit} noValidate>
          <label className="field">
            <span className="label">Material</span>
            <input
              className="input"
              name="material"
              autoComplete="off"
              maxLength={200}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                setError('')
              }}
            />
          </label>
          <div className="filters-row">
            <label className="field">
              <span className="label">Quantidade</span>
              <input
                className="input"
                name="quantidade"
                inputMode="decimal"
                autoComplete="off"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value)
                  setError('')
                }}
              />
            </label>
            <label className="field">
              <span className="label">Unidade</span>
              <input
                className="input"
                name="unidade"
                autoComplete="off"
                maxLength={20}
                value={unit}
                onChange={(e) => {
                  setUnit(e.target.value)
                  setError('')
                }}
              />
            </label>
          </div>
          {error ? (
            <p className="error-text" role="alert">
              {error}
            </p>
          ) : null}
          <div className="btn-row">
            <SubmitButton busy={busy} disabled={!online} busyLabel="Registrando…" className="btn btn--secondary">
              Registrar material
            </SubmitButton>
          </div>
        </form>
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Fotos (bucket privado; URLs assinadas de 1 hora)
// ---------------------------------------------------------------------------

export function PhotosPanel({
  wo,
  photos,
  names,
  userId,
  manager,
  canUpload,
  canRemoveOwn,
  onChanged,
}: {
  wo: WorkOrderDetail
  photos: PhotoEntry[]
  names: Names
  userId: string
  manager: boolean
  canUpload: boolean
  canRemoveOwn: boolean
  onChanged: () => void
}) {
  const notify = useToast()
  const online = useOnline()
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const paths = photos.map((p) => p.storagePath)
  const urls = useResource(`photos:${paths.join(',')}`, () => signPhotoUrls(paths))
  const remaining = Math.max(0, PHOTO_MAX_COUNT - photos.length)

  if (!canUpload && photos.length === 0) return null

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length === 0) return
    if (files.length > remaining) {
      notify(`Você pode enviar mais ${remaining} foto(s) nesta OS.`, 'error')
      return
    }
    let sent = 0
    setProgress({ done: 0, total: files.length })
    for (const file of files) {
      try {
        await uploadPhoto(wo.id, file)
        sent += 1
        setProgress({ done: sent, total: files.length })
      } catch (err) {
        notify(`${file.name}: ${apiErrorMessage(err)}`, 'error')
        if (isStale(err) || isApiError(err, 'photo_limit_reached')) break
      }
    }
    setProgress(null)
    if (sent > 0) notify(sent === 1 ? 'Foto enviada.' : `${sent} fotos enviadas.`, 'success')
    onChanged()
  }

  const remove = async (photo: PhotoEntry) => {
    if (!window.confirm('Remover esta foto da OS?')) return
    setRemoving(photo.id)
    try {
      await removePhoto(photo.id)
      notify('Foto removida.', 'success')
    } catch (err) {
      notify(apiErrorMessage(err), 'error')
    } finally {
      setRemoving(null)
      onChanged()
    }
  }

  const uploading = progress !== null
  const accept = PHOTO_TYPES.join(',')

  return (
    <section className="panel" aria-labelledby="photos-title">
      <div className="panel__head">
        <h2 id="photos-title" className="panel__title">
          Fotos
        </h2>
        <span className="muted num">
          {photos.length}/{PHOTO_MAX_COUNT}
        </span>
      </div>
      {photos.length === 0 ? (
        <p className="muted">Nenhuma foto enviada.</p>
      ) : (
        <ul className="photos">
          {photos.map((p, i) => {
            const url = urls.data?.[p.storagePath]
            const label = `Foto ${i + 1}, enviada por ${names[p.createdBy] ?? '—'} em ${formatDateTime(p.createdAt)}`
            const canRemove = manager || (canRemoveOwn && p.createdBy === userId)
            return (
              <li key={p.id} className="photo">
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label} (abre em nova aba)`}>
                    <img src={url} alt={label} loading="lazy" decoding="async" width={96} height={96} />
                  </a>
                ) : (
                  <span className="skeleton" style={{ display: 'block', height: '100%' }} aria-label={label} />
                )}
                {canRemove ? (
                  <button
                    type="button"
                    aria-label={`Remover foto ${i + 1}`}
                    disabled={!online || removing !== null || uploading}
                    onClick={() => void remove(p)}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      {urls.error ? <p className="error-text">{urls.error}</p> : null}
      {canUpload ? (
        <>
          <p className="hint" aria-live="polite">
            {uploading
              ? `Enviando ${Math.min(progress.done + 1, progress.total)} de ${progress.total}…`
              : remaining > 0
                ? `JPEG, PNG ou WebP, até 5 MB cada. Restam ${remaining} de ${PHOTO_MAX_COUNT}.`
                : `Limite de ${PHOTO_MAX_COUNT} fotos atingido.`}
          </p>
          <input ref={cameraRef} type="file" accept={accept} capture="environment" hidden onChange={onFiles} />
          <input ref={galleryRef} type="file" accept={accept} multiple hidden onChange={onFiles} />
          <div className="btn-row">
            <button
              type="button"
              className="btn btn--secondary"
              disabled={!online || uploading || remaining === 0}
              aria-busy={uploading}
              onClick={() => cameraRef.current?.click()}
            >
              <Icon name="camera" size={18} />
              Câmera
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              disabled={!online || uploading || remaining === 0}
              onClick={() => galleryRef.current?.click()}
            >
              <Icon name="plus" size={18} />
              Galeria
            </button>
          </div>
        </>
      ) : null}
    </section>
  )
}
