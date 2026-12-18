// Estado do protótipo: dados fictícios em memória, salvos só na aba (sessionStorage).
// Simula latência e falha de "servidor" para exibir estados de carregamento e erro.
// Nada aqui é segurança: na Etapa 3 as regras irão para o banco (RLS/RPC).
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { CatalogItem, Material, Priority, Role, Safety, User, WoEvent, WorkOrder } from '../types/domain'
import * as seed from '../lib/mock-data'
import { MIN_SUMMARY, NEXT_STATUS, canRun, type WoAction } from '../lib/permissions'

const STORAGE_KEY = 'os-arena-demo:v1'
const LATENCY_MS = 550
export const MAX_PHOTOS = 10

export type CatalogKind = 'sectors' | 'categories' | 'locations'

interface DemoState {
  users: User[]
  sectors: CatalogItem[]
  categories: CatalogItem[]
  locations: CatalogItem[]
  workOrders: WorkOrder[]
  currentUserId: string | null
  seq: number
  simulateFailure: boolean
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

export interface TransitionInput {
  note?: string
  summary?: string
  safety?: Safety
}

function initialState(): DemoState {
  const workOrders = seed.buildWorkOrders()
  return {
    users: seed.users,
    sectors: seed.sectors,
    categories: seed.categories,
    locations: seed.locations,
    workOrders,
    currentUserId: null,
    seq: workOrders.length,
    simulateFailure: false,
  }
}

function loadState(): DemoState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as DemoState
  } catch {
    // dados corrompidos ou storage indisponível: volta aos dados de exemplo
  }
  return initialState()
}

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))
const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
const now = () => new Date().toISOString()

export class DemoError extends Error {}

function useDemoState() {
  const [state, setState] = useState<DemoState>(loadState)
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
    // Fotos usam URLs temporárias do navegador e não sobrevivem a um recarregamento.
    const persisted = { ...state, workOrders: state.workOrders.map((wo) => ({ ...wo, photos: [] })) }
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
    } catch {
      // armazenamento cheio ou bloqueado: o protótipo segue só em memória
    }
  }, [state])

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null

  /** Aplica uma alteração depois da latência simulada; falha se "Simular falha" estiver ligado. */
  const commit = useCallback(async <T,>(mutate: (s: DemoState) => { next: DemoState; result: T }): Promise<T> => {
    await sleep(LATENCY_MS)
    if (!navigator.onLine) throw new DemoError('Sem conexão. Nada foi salvo.')
    if (stateRef.current.simulateFailure) throw new DemoError('Não foi possível salvar. Tente novamente.')
    const { next, result } = mutate(stateRef.current)
    stateRef.current = next
    setState(next)
    return result
  }, [])

  const actorId = () => {
    const id = stateRef.current.currentUserId
    if (!id) throw new DemoError('Sessão de demonstração encerrada.')
    return id
  }

  const updateWo = (s: DemoState, id: string, fn: (wo: WorkOrder) => WorkOrder): DemoState => ({
    ...s,
    workOrders: s.workOrders.map((wo) => (wo.id === id ? { ...fn(wo), version: wo.version + 1 } : wo)),
  })

  const withParticipant = (wo: WorkOrder, userId: string, users: User[]) => {
    const user = users.find((u) => u.id === userId)
    return user && !wo.participantIds.includes(userId) ? { ...wo, participantIds: [...wo.participantIds, userId] } : wo
  }

  const actions = {
    login: (userId: string) => setState((s) => ({ ...s, currentUserId: userId })),
    logout: () => setState((s) => ({ ...s, currentUserId: null })),
    setSimulateFailure: (on: boolean) => setState((s) => ({ ...s, simulateFailure: on })),
    reset: () => {
      const currentUserId = stateRef.current.currentUserId
      setState({ ...initialState(), currentUserId })
    },

    createWorkOrder: (input: WorkOrderInput) =>
      commit((s) => {
        const by = actorId()
        const seq = s.seq + 1
        const code = `OS-2026-${String(seq).padStart(4, '0')}`
        const at = now()
        const wo: WorkOrder = {
          ...input,
          id: uid('wo'),
          code,
          status: 'aberta',
          safety: seed.emptySafety(),
          diagnosis: '',
          notes: '',
          executionSummary: '',
          materials: [],
          photos: [],
          participantIds: [],
          events: [{ id: uid('e'), type: 'criada', at, by }],
          createdAt: at,
          createdBy: by,
          version: 1,
        }
        return { next: { ...s, seq, workOrders: [wo, ...s.workOrders] }, result: code }
      }),

    updateWorkOrder: (id: string, input: WorkOrderInput) =>
      commit((s) => {
        const by = actorId()
        const next = updateWo(s, id, (wo) => {
          const events: WoEvent[] =
            wo.sectorId === input.sectorId
              ? wo.events
              : [...wo.events, { id: uid('e'), type: 'setor_alterado', at: now(), by }]
          return { ...wo, ...input, events }
        })
        return { next, result: undefined }
      }),

    transition: (id: string, action: WoAction, input: TransitionInput = {}) =>
      commit((s) => {
        const by = actorId()
        const user = s.users.find((u) => u.id === by)
        const wo = s.workOrders.find((w) => w.id === id)
        if (!user || !wo || !canRun(user, wo, action)) throw new DemoError('Esta ação não está disponível para esta OS.')
        if (action === 'concluir' && (input.summary ?? '').trim().length < MIN_SUMMARY) {
          throw new DemoError(`Descreva o serviço executado (mínimo de ${MIN_SUMMARY} caracteres).`)
        }
        const typeByAction = {
          iniciar: 'iniciada',
          pausar: 'pausada',
          retomar: 'retomada',
          concluir: 'concluida',
          cancelar: 'cancelada',
          reabrir: 'reaberta',
        } as const
        const event: WoEvent = { id: uid('e'), type: typeByAction[action], at: now(), by, note: input.note?.trim() || undefined }
        const executes = action === 'iniciar' || action === 'pausar' || action === 'retomar' || action === 'concluir'
        const next = updateWo(s, id, (current) => {
          const base = executes ? withParticipant(current, by, s.users) : current
          return {
            ...base,
            status: NEXT_STATUS[action],
            executionSummary: action === 'concluir' ? (input.summary ?? '').trim() : base.executionSummary,
            safety: action === 'concluir' && input.safety ? input.safety : base.safety,
            events: [...base.events, event],
          }
        })
        return { next, result: undefined }
      }),

    saveExecution: (id: string, fields: { diagnosis: string; notes: string }) =>
      commit((s) => {
        const by = actorId()
        return { next: updateWo(s, id, (wo) => ({ ...withParticipant(wo, by, s.users), ...fields })), result: undefined }
      }),

    addMaterial: (id: string, material: Omit<Material, 'id' | 'addedBy'>) =>
      commit((s) => {
        const by = actorId()
        const next = updateWo(s, id, (wo) => ({
          ...withParticipant(wo, by, s.users),
          materials: [...wo.materials, { ...material, id: uid('m'), addedBy: by }],
        }))
        return { next, result: undefined }
      }),

    removeMaterial: (id: string, materialId: string) =>
      commit((s) => ({
        next: updateWo(s, id, (wo) => ({ ...wo, materials: wo.materials.filter((m) => m.id !== materialId) })),
        result: undefined,
      })),

    addPhotos: (id: string, files: File[]) =>
      commit((s) => {
        const by = actorId()
        const wo = s.workOrders.find((w) => w.id === id)
        if (!wo) throw new DemoError('OS não encontrada.')
        const room = MAX_PHOTOS - wo.photos.length
        if (files.length > room) throw new DemoError(`Limite de ${MAX_PHOTOS} fotos por OS.`)
        const photos = files.map((file) => ({ id: uid('p'), url: URL.createObjectURL(file), name: file.name, addedBy: by, at: now() }))
        return { next: updateWo(s, id, (w) => ({ ...withParticipant(w, by, s.users), photos: [...w.photos, ...photos] })), result: undefined }
      }),

    removePhoto: (id: string, photoId: string) =>
      commit((s) => ({
        next: updateWo(s, id, (wo) => ({ ...wo, photos: wo.photos.filter((p) => p.id !== photoId) })),
        result: undefined,
      })),

    addParticipant: (id: string, userId: string) =>
      commit((s) => ({ next: updateWo(s, id, (wo) => withParticipant(wo, userId, s.users)), result: undefined })),

    addCatalogItem: (kind: CatalogKind, name: string) =>
      commit((s) => {
        const clean = name.trim()
        if (s[kind].some((item) => item.name.toLocaleLowerCase('pt-BR') === clean.toLocaleLowerCase('pt-BR'))) {
          throw new DemoError('Já existe um item com esse nome.')
        }
        return { next: { ...s, [kind]: [...s[kind], { id: uid(kind[0]), name: clean, active: true }] }, result: undefined }
      }),

    renameCatalogItem: (kind: CatalogKind, itemId: string, name: string) =>
      commit((s) => ({
        next: { ...s, [kind]: s[kind].map((item) => (item.id === itemId ? { ...item, name: name.trim() } : item)) },
        result: undefined,
      })),

    toggleCatalogItem: (kind: CatalogKind, itemId: string) =>
      commit((s) => ({
        next: { ...s, [kind]: s[kind].map((item) => (item.id === itemId ? { ...item, active: !item.active } : item)) },
        result: undefined,
      })),

    createUser: (input: { name: string; email: string; role: Role; sectorId: string | null }) =>
      commit((s) => {
        if (s.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase())) {
          throw new DemoError('Já existe um usuário com esse e-mail.')
        }
        const user: User = { ...input, name: input.name.trim(), email: input.email.trim(), id: uid('u'), active: true }
        return { next: { ...s, users: [...s.users, user] }, result: user.id }
      }),

    updateUser: (userId: string, patch: Partial<Pick<User, 'sectorId' | 'active'>>) =>
      commit((s) => {
        if (userId === s.currentUserId && patch.active === false) throw new DemoError('Você não pode desativar o próprio usuário.')
        return { next: { ...s, users: s.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)) }, result: undefined }
      }),
  }

  return { state, currentUser, actions }
}

type DemoContextValue = ReturnType<typeof useDemoState>

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const value = useDemoState()
  return <DemoContext value={value}>{children}</DemoContext>
}

export function useDemo() {
  const ctx = use(DemoContext)
  if (!ctx) throw new Error('useDemo precisa estar dentro de <DemoProvider>')
  return ctx
}

/** Usuário logado no protótipo; as rotas internas só renderizam com alguém logado. */
export function useCurrentUser() {
  const { currentUser } = useDemo()
  if (!currentUser) throw new Error('Nenhum usuário de demonstração ativo')
  return currentUser
}

export function errorMessage(err: unknown) {
  return err instanceof DemoError ? err.message : 'Algo deu errado. Tente novamente.'
}
