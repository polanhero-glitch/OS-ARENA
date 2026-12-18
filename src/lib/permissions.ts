// Regras de acesso usadas apenas para moldar a interface do protótipo.
// ATENÇÃO: isto não é segurança. Na Etapa 3 as mesmas regras serão impostas no banco (RLS/RPC).
import type { Status, User, WorkOrder } from '../types/domain'

export const isManager = (user: User) => user.role === 'gestor'

/** Gestor vê todas as OS; funcionário vê apenas as do próprio setor. */
export const canView = (user: User, wo: WorkOrder) => isManager(user) || user.sectorId === wo.sectorId

/** Executar = iniciar, pausar, retomar, concluir e registrar execução. */
export const canExecute = (user: User, wo: WorkOrder) =>
  user.active && canView(user, wo) && (wo.status === 'aberta' || wo.status === 'em_andamento' || wo.status === 'pausada')

export const isFinal = (status: Status) => status === 'concluida' || status === 'cancelada'

export type WoAction = 'iniciar' | 'pausar' | 'retomar' | 'concluir' | 'cancelar' | 'reabrir'

const ALLOWED: Record<WoAction, Status[]> = {
  iniciar: ['aberta'],
  pausar: ['em_andamento'],
  retomar: ['pausada'],
  concluir: ['em_andamento'],
  cancelar: ['aberta', 'em_andamento', 'pausada'],
  reabrir: ['concluida'],
}

export const NEXT_STATUS: Record<WoAction, Status> = {
  iniciar: 'em_andamento',
  pausar: 'pausada',
  retomar: 'em_andamento',
  concluir: 'concluida',
  cancelar: 'cancelada',
  reabrir: 'em_andamento',
}

export function canRun(user: User, wo: WorkOrder, action: WoAction) {
  if (!ALLOWED[action].includes(wo.status)) return false
  if (action === 'cancelar' || action === 'reabrir') return isManager(user)
  return canExecute(user, wo)
}

export const MIN_SUMMARY = 10
