// Camada de dados real das OS e cadastros (Etapa 4). Tudo passa pelo Supabase com a sessão do
// usuário: o banco (RLS + RPCs) decide o que cada um vê e pode fazer. Nada aqui é segurança.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { CatalogItem, EventType, Priority, Status } from '../../types/domain'

export type CatalogKind = 'sectors' | 'categories' | 'locations'

/** OS como aparece em listas e cartões (nomes já resolvidos; "—" quando o cadastro não é visível). */
export interface WorkOrderSummary {
  id: string
  code: string
  title: string
  status: Status
  priority: Priority
  sectorId: string
  sectorName: string
  locationId: string
  locationName: string
  locationDetail: string | null
  createdAt: string
}

export interface WorkOrderDetail extends WorkOrderSummary {
  description: string
  categoryId: string
  categoryName: string
  requiresSafety: boolean
  createdBy: string
  cancelReason: string | null
  canceledBy: string | null
  canceledAt: string | null
  updatedAt: string
  version: number
  diagnosis: string | null
  observations: string | null
  pauseReason: string | null
  reopenReason: string | null
  reopenedBy: string | null
  reopenedAt: string | null
  completionCount: number
}

export interface Completion {
  id: number
  cycle: number
  summary: string
  completedBy: string
  completedAt: string
}

export interface Participant {
  userId: string
  origin: 'acao' | 'manual'
  addedBy: string
  createdAt: string
}

export interface MaterialEntry {
  id: string
  description: string
  unit: string
  quantity: number
  createdBy: string
  createdAt: string
}

export interface PhotoEntry {
  id: string
  storagePath: string
  createdBy: string
  createdAt: string
}

export interface WorkOrderEvent {
  id: string
  type: EventType
  actorId: string
  note: string | null
  createdAt: string
}

export interface WorkOrderInput {
  title: string
  description: string
  categoryId: string
  sectorId: string
  locationId: string
  locationDetail: string
  priority: Priority
  requiresSafety: boolean
}

export interface WorkOrderFilters {
  status: Status | null
  priority: Priority | null
  sectorId: string | null
  categoryId: string | null
  /** Datas no formato AAAA-MM-DD, interpretadas no fuso de São Paulo. */
  from: string | null
  to: string | null
  search: string
}

// ---------------------------------------------------------------------------
// Erros
// ---------------------------------------------------------------------------

const MESSAGES: Record<string, string> = {
  not_configured: 'O app não está conectado ao servidor. Verifique a configuração do Supabase.',
  network: 'Não foi possível falar com o servidor. Verifique a conexão e tente novamente.',
  actor_not_active_manager: 'Somente gestores ativos podem fazer isso.',
  work_order_not_found: 'OS não encontrada ou fora do seu setor.',
  work_order_final: 'Esta OS já foi concluída ou cancelada e não pode mais ser alterada.',
  version_conflict: 'Esta OS foi alterada por outra pessoa enquanto você editava. Recarregue para ver a versão atual.',
  update_failed: 'Não foi possível salvar a OS. Recarregue e tente novamente.',
  invalid_transition: 'Esta mudança de status não é permitida.',
  cancel_reason_required: 'Informe o motivo do cancelamento (mínimo de 3 caracteres).',
  immutable_column: 'Este campo não pode ser alterado.',
  id_conflict: 'Não foi possível registrar a OS. Recarregue a página e tente novamente.',
  sector_not_found: 'Setor não encontrado.',
  sector_inactive: 'Este setor está inativo. Escolha outro.',
  category_not_found: 'Categoria não encontrada.',
  category_inactive: 'Esta categoria está inativa. Escolha outra.',
  location_not_found: 'Local não encontrado.',
  location_inactive: 'Este local está inativo. Escolha outro.',
  sector_has_active_staff: 'Há funcionários ativos neste setor. Mova-os antes de desativá-lo.',
  unique: 'Já existe um item com esse nome.',
  forbidden: 'Você não tem permissão para esta ação.',
  invalid: 'Dados inválidos. Revise os campos e tente novamente.',
  actor_not_allowed: 'Você não pode alterar esta OS.',
  execution_not_editable: 'Diagnóstico e observações só podem ser salvos com a OS em andamento ou pausada.',
  execution_text_too_long: 'Diagnóstico e observações aceitam até 4000 caracteres cada.',
  safety_requirement_locked:
    'Esta OS já exige registro de segurança. A exigência não pode ser removida enquanto a regra do checklist (P-09) estiver pendente.',
  safety_checklist_pending:
    'Esta OS exige registro de segurança. A conclusão fica bloqueada até a regra do checklist (P-09) ser aprovada.',
  summary_required: 'Descreva o serviço executado (mínimo de 10 caracteres).',
  summary_too_long: 'O resumo aceita até 4000 caracteres.',
  completion_report_required: 'Informe o relatório de conclusão.',
  reopen_reason_required: 'Informe o motivo da reabertura (mínimo de 3 caracteres).',
  reopen_reason_too_long: 'O motivo aceita até 500 caracteres.',
  pause_reason_too_long: 'O motivo da pausa aceita até 500 caracteres.',
  participant_required: 'Somente quem já participa da OS pode adicionar participantes.',
  participant_not_eligible: 'Esta pessoa não pode participar: precisa ser funcionário ativo do setor da OS.',
  participant_exists: 'Esta pessoa já participa da OS.',
  material_invalid: 'Informe descrição (2 a 200 caracteres) e unidade (até 20 caracteres).',
  material_quantity_invalid: 'Quantidade deve ser maior que zero e no máximo 999.999.',
  photo_limit_reached: 'Limite de 10 fotos por OS atingido.',
  photo_type_invalid: 'Formato não aceito. Envie JPEG, PNG ou WebP.',
  photo_too_large: 'A foto passa de 5 MB. Reduza o tamanho e tente de novo.',
  photo_upload_missing: 'O envio da foto não foi concluído. Tente de novo.',
  photo_not_found: 'Foto não encontrada.',
  photo_not_owner: 'Você só pode remover as fotos que enviou, enquanto a OS não for final.',
  upload_failed: 'Não foi possível enviar a foto. Verifique a conexão e tente de novo.',
}

export class ApiError extends Error {
  readonly code: string
  constructor(code: string) {
    super(MESSAGES[code] ?? 'Algo deu errado. Tente novamente.')
    this.code = code
  }
}

interface DbError {
  code?: string
  message?: string
}

function toApiError(error: DbError): ApiError {
  const message = error.message ?? ''
  if (error.code === 'P0001' && message in MESSAGES) return new ApiError(message)
  if (error.code === '23505') return new ApiError('unique')
  if (error.code === '42501') return new ApiError('forbidden')
  if (error.code === '23514' || error.code === '22P02' || error.code === '23502') return new ApiError('invalid')
  if (!error.code || /fetch|network|load failed/i.test(message)) return new ApiError('network')
  return new ApiError('unknown')
}

export function apiErrorMessage(err: unknown) {
  if (err instanceof ApiError) return err.message
  return MESSAGES.network
}

export const isApiError = (err: unknown, code: string) => err instanceof ApiError && err.code === code

/** Erros que indicam que a tela está desatualizada: recarregar mostra o estado real. */
export const isStale = (err: unknown) =>
  ['version_conflict', 'work_order_final', 'invalid_transition', 'execution_not_editable'].some((code) => isApiError(err, code))

function db() {
  if (!supabase) throw new ApiError('not_configured')
  return supabase
}

/** Executa uma chamada do supabase-js e converte erros (inclusive de rede) em ApiError. */
async function run<T>(call: () => PromiseLike<{ data: T; error: DbError | null }>): Promise<T> {
  let result: { data: T; error: DbError | null }
  try {
    result = await call()
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError('network')
  }
  if (result.error) throw toApiError(result.error)
  return result.data
}

/** Como `run`, para chamadas que retornam lista: `null` vira lista vazia. */
async function runList<T>(call: () => PromiseLike<{ data: T[] | null; error: DbError | null }>): Promise<T[]> {
  return (await run(call)) ?? []
}

// ---------------------------------------------------------------------------
// Cadastros (setores, categorias, locais)
// ---------------------------------------------------------------------------

export function fetchCatalog(kind: CatalogKind): Promise<CatalogItem[]> {
  return runList(() => db().from(kind).select('id, name, active').order('name'))
}

export async function addCatalogItem(kind: CatalogKind, name: string) {
  await run(() => db().from(kind).insert({ name: name.trim() }))
}

export async function updateCatalogItem(kind: CatalogKind, id: string, changes: { name?: string; active?: boolean }) {
  const patch = changes.name === undefined ? changes : { ...changes, name: changes.name.trim() }
  const rows = await runList(() => db().from(kind).update(patch).eq('id', id).select('id'))
  if (rows.length === 0) throw new ApiError('forbidden')
}

export interface Catalogs {
  sectors: CatalogItem[]
  categories: CatalogItem[]
  locations: CatalogItem[]
}

export async function fetchCatalogs(): Promise<Catalogs> {
  const [sectors, categories, locations] = await Promise.all([
    fetchCatalog('sectors'),
    fetchCatalog('categories'),
    fetchCatalog('locations'),
  ])
  return { sectors, categories, locations }
}

// ---------------------------------------------------------------------------
// OS: leitura
// ---------------------------------------------------------------------------

const SUMMARY_COLUMNS =
  'id, code, title, status, priority, sector_id, location_id, location_detail, created_at, sector:sectors(name), location:locations(name)'

interface SummaryRow {
  id: string
  code: string
  title: string
  status: Status
  priority: Priority
  sector_id: string
  location_id: string
  location_detail: string | null
  created_at: string
  sector: { name: string } | null
  location: { name: string } | null
}

const toSummary = (row: SummaryRow): WorkOrderSummary => ({
  id: row.id,
  code: row.code,
  title: row.title,
  status: row.status,
  priority: row.priority,
  sectorId: row.sector_id,
  sectorName: row.sector?.name ?? '—',
  locationId: row.location_id,
  locationName: row.location?.name ?? '—',
  locationDetail: row.location_detail,
  createdAt: row.created_at,
})

/** Início do dia (00:00) em São Paulo. O Brasil não usa horário de verão desde 2019: UTC−03 fixo. */
const startOfDaySP = (date: string) => `${date}T00:00:00-03:00`

function nextDay(date: string) {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo. */
export function todaySP() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
}

/** Remove caracteres que têm significado na sintaxe de filtros do PostgREST ou em LIKE. */
const cleanTerm = (term: string) => term.replace(/[,()%_*\\"':.]/g, ' ').replace(/\s+/g, ' ').trim()

// O builder do supabase-js tem tipos encadeados complexos; aqui só precisamos dos filtros em comum.
interface Filterable<Q> {
  eq(column: string, value: string): Q
  gte(column: string, value: string): Q
  lt(column: string, value: string): Q
  or(filters: string): Q
}

function applyFilters<Q extends Filterable<Q>>(query: Q, f: Omit<WorkOrderFilters, 'status'>, locationIds: string[]): Q {
  let q = query
  if (f.priority) q = q.eq('priority', f.priority)
  if (f.sectorId) q = q.eq('sector_id', f.sectorId)
  if (f.categoryId) q = q.eq('category_id', f.categoryId)
  if (f.from) q = q.gte('created_at', startOfDaySP(f.from))
  if (f.to) q = q.lt('created_at', startOfDaySP(nextDay(f.to)))
  const term = cleanTerm(f.search)
  if (term) {
    const parts = [`code.ilike.%${term}%`, `title.ilike.%${term}%`, `location_detail.ilike.%${term}%`]
    if (locationIds.length) parts.push(`location_id.in.(${locationIds.join(',')})`)
    q = q.or(parts.join(','))
  }
  return q
}

export interface WorkOrderPage {
  items: WorkOrderSummary[]
  total: number
  /** Quantidade por status com os demais filtros aplicados (para os chips). */
  counts: Record<Status, number>
}

const STATUSES: Status[] = ['aberta', 'em_andamento', 'pausada', 'concluida', 'cancelada']

export async function fetchWorkOrders(filters: WorkOrderFilters, limit: number, locations: CatalogItem[]): Promise<WorkOrderPage> {
  const term = cleanTerm(filters.search).toLocaleLowerCase('pt-BR')
  const locationIds = term
    ? locations.filter((l) => l.name.toLocaleLowerCase('pt-BR').includes(term)).map((l) => l.id)
    : []

  const list = async () => {
    let q = applyFilters(db().from('work_orders').select(SUMMARY_COLUMNS, { count: 'exact' }), filters, locationIds)
    if (filters.status) q = q.eq('status', filters.status)
    const { data, count, error } = await q
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(0, limit - 1)
    if (error) throw toApiError(error)
    return { items: (data as unknown as SummaryRow[]).map(toSummary), total: count ?? 0 }
  }

  const countFor = async (status: Status) => {
    const q = applyFilters(db().from('work_orders').select('id', { count: 'exact', head: true }), filters, locationIds)
    const { count, error } = await q.eq('status', status)
    if (error) throw toApiError(error)
    return count ?? 0
  }

  try {
    const [page, ...counts] = await Promise.all([list(), ...STATUSES.map(countFor)])
    return { ...page, counts: Object.fromEntries(STATUSES.map((s, i) => [s, counts[i]])) as Record<Status, number> }
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError('network')
  }
}

export async function countWorkOrders(status: Status) {
  try {
    const { count, error } = await db().from('work_orders').select('id', { count: 'exact', head: true }).eq('status', status)
    if (error) throw toApiError(error)
    return count ?? 0
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError('network')
  }
}

/** OS concluídas hoje (dia civil de São Paulo), pela conclusão do ciclo atual. Calculado no banco. */
export function countConcludedToday() {
  return run(() => db().rpc('wo_count_concluded_today'))
}

/** OS ativas (não finais), da maior prioridade para a menor e, dentro dela, da mais antiga. */
export async function fetchActiveWorkOrders(options: { statuses: Status[]; priorities?: Priority[]; limit: number }) {
  const rows = await run(() => {
    let q = db().from('work_orders').select(SUMMARY_COLUMNS).in('status', options.statuses)
    if (options.priorities) q = q.in('priority', options.priorities)
    return q.order('priority', { ascending: false }).order('created_at', { ascending: true }).limit(options.limit)
  })
  return (rows as unknown as SummaryRow[]).map(toSummary)
}

const DETAIL_COLUMNS =
  'id, code, title, description, status, priority, sector_id, category_id, location_id, location_detail, requires_safety, created_by, created_at, updated_at, cancel_reason, canceled_by, canceled_at, version, diagnosis, observations, pause_reason, reopen_reason, reopened_by, reopened_at, completion_count, sector:sectors(name), category:categories(name), location:locations(name)'

interface DetailRow extends SummaryRow {
  description: string
  category_id: string
  requires_safety: boolean
  created_by: string
  updated_at: string
  cancel_reason: string | null
  canceled_by: string | null
  canceled_at: string | null
  version: number
  diagnosis: string | null
  observations: string | null
  pause_reason: string | null
  reopen_reason: string | null
  reopened_by: string | null
  reopened_at: string | null
  completion_count: number
  category: { name: string } | null
}

export interface WorkOrderFull {
  wo: WorkOrderDetail
  events: WorkOrderEvent[]
  completions: Completion[]
  participants: Participant[]
  materials: MaterialEntry[]
  photos: PhotoEntry[]
  /** Nomes de autor, atores, participantes, autores de relatórios, materiais e fotos, por id. */
  names: Record<string, string>
}

/** Busca a OS pelo código. Retorna null se não existir ou não for visível para o usuário (RLS). */
export async function fetchWorkOrderByCode(code: string): Promise<WorkOrderFull | null> {
  const row = await run(() => db().from('work_orders').select(DETAIL_COLUMNS).eq('code', code).maybeSingle())
  if (!row) return null
  const r = row as unknown as DetailRow
  const id = r.id
  const [events, actors, completions, participants, materials, photos] = await Promise.all([
    runList(() =>
      db()
        .from('work_order_events')
        .select('id, type, actor_id, note, created_at')
        .eq('work_order_id', id)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true }),
    ),
    runList(() => db().rpc('wo_actor_names', { p_work_order_id: id })),
    runList(() =>
      db()
        .from('work_order_completions')
        .select('id, cycle, summary, completed_by, completed_at')
        .eq('work_order_id', id)
        .order('cycle', { ascending: false }),
    ),
    runList(() =>
      db()
        .from('work_order_participants')
        .select('user_id, origin, added_by, created_at')
        .eq('work_order_id', id)
        .order('created_at', { ascending: true }),
    ),
    runList(() =>
      db()
        .from('work_order_materials')
        .select('id, description, unit, quantity, created_by, created_at')
        .eq('work_order_id', id)
        .order('created_at', { ascending: true }),
    ),
    runList(() =>
      db()
        .from('work_order_photos')
        .select('id, storage_path, created_by, created_at')
        .eq('work_order_id', id)
        .eq('status', 'ready')
        .order('created_at', { ascending: true }),
    ),
  ])
  return {
    wo: {
      ...toSummary(r),
      description: r.description,
      categoryId: r.category_id,
      categoryName: r.category?.name ?? '—',
      requiresSafety: r.requires_safety,
      createdBy: r.created_by,
      cancelReason: r.cancel_reason,
      canceledBy: r.canceled_by,
      canceledAt: r.canceled_at,
      updatedAt: r.updated_at,
      version: r.version,
      diagnosis: r.diagnosis,
      observations: r.observations,
      pauseReason: r.pause_reason,
      reopenReason: r.reopen_reason,
      reopenedBy: r.reopened_by,
      reopenedAt: r.reopened_at,
      completionCount: r.completion_count,
    },
    events: events.map((e) => ({ id: String(e.id), type: e.type, actorId: e.actor_id, note: e.note, createdAt: e.created_at })),
    completions: completions.map((c) => ({
      id: c.id,
      cycle: c.cycle,
      summary: c.summary,
      completedBy: c.completed_by,
      completedAt: c.completed_at,
    })),
    participants: participants.map((p) => ({
      userId: p.user_id,
      origin: p.origin === 'manual' ? 'manual' : 'acao',
      addedBy: p.added_by,
      createdAt: p.created_at,
    })),
    materials: materials.map((m) => ({
      id: m.id,
      description: m.description,
      unit: m.unit,
      quantity: Number(m.quantity),
      createdBy: m.created_by,
      createdAt: m.created_at,
    })),
    photos: photos.map((p) => ({ id: p.id, storagePath: p.storage_path, createdBy: p.created_by, createdAt: p.created_at })),
    names: Object.fromEntries(actors.map((a) => [a.id, a.full_name])),
  }
}

// ---------------------------------------------------------------------------
// OS: escrita (somente via RPC; o servidor define código, autor, datas, status e versão)
// ---------------------------------------------------------------------------

const optional = (value: string) => (value.trim() ? value.trim() : null)

/** Abre a OS. O id vem do cliente só para tornar o envio idempotente em caso de nova tentativa. */
export async function createWorkOrder(id: string, input: WorkOrderInput) {
  const rows = await runList(() =>
    db().rpc('wo_create', {
      p_id: id,
      p_title: input.title.trim(),
      p_description: input.description.trim(),
      p_category_id: input.categoryId,
      p_sector_id: input.sectorId,
      p_location_id: input.locationId,
      p_location_detail: optional(input.locationDetail) ?? undefined,
      p_priority: input.priority,
      p_requires_safety: input.requiresSafety,
    }),
  )
  const created = rows[0]
  if (!created) throw new ApiError('update_failed')
  return created
}

export async function updateWorkOrder(id: string, expectedVersion: number, input: WorkOrderInput) {
  const rows = await runList(() =>
    db().rpc('wo_update', {
      p_id: id,
      p_expected_version: expectedVersion,
      p_title: input.title.trim(),
      p_description: input.description.trim(),
      p_category_id: input.categoryId,
      p_sector_id: input.sectorId,
      p_location_id: input.locationId,
      // O tipo gerado não marca o parâmetro como anulável, mas o banco aceita null (limpa o complemento).
      p_location_detail: optional(input.locationDetail) as string,
      p_priority: input.priority,
      p_requires_safety: input.requiresSafety,
    }),
  )
  if (!rows[0]) throw new ApiError('update_failed')
  return rows[0]
}

export async function cancelWorkOrder(id: string, expectedVersion: number, reason: string) {
  const rows = await runList(() => db().rpc('wo_cancel', { p_id: id, p_expected_version: expectedVersion, p_reason: reason.trim() }))
  if (!rows[0]) throw new ApiError('update_failed')
  return rows[0]
}

// ---------------------------------------------------------------------------
// Execução (Etapa 5): transições, dados de execução, participantes, materiais e fotos
// ---------------------------------------------------------------------------

async function firstRow<T>(call: () => PromiseLike<{ data: T[] | null; error: DbError | null }>) {
  const rows = await runList(call)
  if (!rows[0]) throw new ApiError('update_failed')
  return rows[0]
}

export const startWorkOrder = (id: string, version: number) =>
  firstRow(() => db().rpc('wo_start', { p_id: id, p_expected_version: version }))

export const pauseWorkOrder = (id: string, version: number, reason: string) =>
  firstRow(() => db().rpc('wo_pause', { p_id: id, p_expected_version: version, p_reason: optional(reason) ?? undefined }))

export const resumeWorkOrder = (id: string, version: number) =>
  firstRow(() => db().rpc('wo_resume', { p_id: id, p_expected_version: version }))

export const completeWorkOrder = (id: string, version: number, summary: string) =>
  firstRow(() => db().rpc('wo_complete', { p_id: id, p_expected_version: version, p_summary: summary.trim() }))

export const reopenWorkOrder = (id: string, version: number, reason: string) =>
  firstRow(() => db().rpc('wo_reopen', { p_id: id, p_expected_version: version, p_reason: reason.trim() }))

export const saveExecution = (id: string, version: number, diagnosis: string, observations: string) =>
  firstRow(() =>
    db().rpc('wo_save_execution', {
      p_id: id,
      p_expected_version: version,
      // O banco aceita null (campo vazio); o tipo gerado não marca como anulável.
      p_diagnosis: optional(diagnosis) as string,
      p_observations: optional(observations) as string,
    }),
  )

export const fetchParticipantCandidates = (workOrderId: string) =>
  runList(() => db().rpc('wo_participant_candidates', { p_work_order_id: workOrderId }))

export async function addParticipant(workOrderId: string, userId: string) {
  await run(() => db().rpc('wo_add_participant', { p_work_order_id: workOrderId, p_user_id: userId }))
}

export async function addMaterial(workOrderId: string, description: string, unit: string, quantity: number) {
  await run(() =>
    db().rpc('wo_add_material', {
      p_work_order_id: workOrderId,
      p_description: description.trim(),
      p_unit: unit.trim(),
      p_quantity: quantity,
    }),
  )
}

export const PHOTO_BUCKET = 'os-fotos'
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024
export const PHOTO_MAX_COUNT = 10
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Envia uma foto: reserva no banco (que aplica limite, tipo e tamanho), envia ao Storage no caminho
 * reservado (sem sobrescrever) e confirma. Se o envio falhar, a reserva é cancelada.
 */
export async function uploadPhoto(workOrderId: string, file: File) {
  if (!PHOTO_TYPES.includes(file.type)) throw new ApiError('photo_type_invalid')
  if (file.size > PHOTO_MAX_BYTES) throw new ApiError('photo_too_large')
  const reservation = await firstRow(() =>
    db().rpc('wo_photo_reserve', { p_work_order_id: workOrderId, p_mime_type: file.type, p_size_bytes: file.size }),
  )
  try {
    const { error } = await db()
      .storage.from(PHOTO_BUCKET)
      .upload(reservation.storage_path, file, { contentType: file.type, upsert: false, cacheControl: '3600' })
    if (error) throw new ApiError('upload_failed')
    await run(() => db().rpc('wo_photo_confirm', { p_photo_id: reservation.id }))
  } catch (err) {
    // Libera a vaga: apaga o objeto (se chegou a subir) e cancela a reserva pendente. Falhas aqui
    // são toleradas; reservas esquecidas expiram no servidor.
    await db().storage.from(PHOTO_BUCKET).remove([reservation.storage_path]).catch(() => undefined)
    await Promise.resolve(db().rpc('wo_photo_remove', { p_photo_id: reservation.id })).catch(() => undefined)
    if (err instanceof ApiError) throw err
    throw new ApiError('upload_failed')
  }
}

/** Remove a foto: marca como removida no banco (regras de autoria/setor) e apaga o objeto. */
export async function removePhoto(photoId: string) {
  const path = await run(() => db().rpc('wo_photo_remove', { p_photo_id: photoId }))
  // O registro já está removido; se o objeto não puder ser apagado agora, ele fica inacessível
  // (leitura exige foto "ready") e pode ser limpo depois.
  if (path) await db().storage.from(PHOTO_BUCKET).remove([path]).catch(() => undefined)
}

/** URLs assinadas (1 hora) para exibir as fotos; o bucket é privado. */
export async function signPhotoUrls(paths: string[]) {
  if (paths.length === 0) return {}
  const data = await run(() => db().storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600))
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path ?? '', d.signedUrl]))
}

// ---------------------------------------------------------------------------
// Histórico individual
// ---------------------------------------------------------------------------

export interface HistoryEntry {
  workOrderId: string
  code: string
  title: string
  status: Status
  sectorName: string
  origin: 'acao' | 'manual'
  joinedAt: string
  lastCompletedAt: string | null
  canOpen: boolean
}

export async function fetchIndividualHistory(userId: string): Promise<HistoryEntry[]> {
  const rows = await runList(() => db().rpc('wo_individual_history', { p_user_id: userId }))
  return rows.map((r) => ({
    workOrderId: r.work_order_id,
    code: r.code,
    title: r.title,
    status: r.status,
    sectorName: r.sector_name,
    origin: r.origin === 'manual' ? 'manual' : 'acao',
    joinedAt: r.joined_at,
    lastCompletedAt: r.last_completed_at,
    canOpen: r.can_open,
  }))
}

/** Pessoas cujo histórico o gestor pode consultar (RLS decide quem é visível). */
export async function fetchPeople() {
  const rows = await runList(() => db().from('profiles').select('id, full_name, role, active').order('full_name'))
  return rows.map((r) => ({ id: r.id, name: r.full_name, role: r.role, active: r.active }))
}

// ---------------------------------------------------------------------------
// Hook simples de carregamento (sem cache global; cada tela busca o que precisa)
// ---------------------------------------------------------------------------

export interface Resource<T> {
  data: T | undefined
  error: string | null
  loading: boolean
  reload: () => void
}

/**
 * Carrega dados assíncronos e refaz a busca quando `key` muda. Respostas antigas são descartadas,
 * então digitar rápido na busca não mostra resultado fora de ordem.
 */
export function useResource<T>(key: string, load: () => Promise<T>): Resource<T> {
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<{ token: string; data?: T; error: string | null }>({ token: '', error: null })
  const token = `${key}#${nonce}`

  useEffect(() => {
    let active = true
    load().then(
      (data) => {
        if (active) setState({ token, data, error: null })
      },
      (err: unknown) => {
        if (active) setState((prev) => ({ token, data: prev.data, error: apiErrorMessage(err) }))
      },
    )
    return () => {
      active = false
    }
    // `load` muda a cada render; a busca é controlada por `key` (+ reload).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  const loading = state.token !== token
  return { data: state.data, error: loading ? null : state.error, loading, reload }
}

export function useCatalogs() {
  return useResource('catalogs', fetchCatalogs)
}
