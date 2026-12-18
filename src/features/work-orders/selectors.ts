import type { User, WorkOrder } from '../../types/domain'
import { PRIORITY_RANK } from '../../lib/format'
import { canView, isFinal } from '../../lib/permissions'

export const visibleTo = (user: User, list: WorkOrder[]) => list.filter((wo) => canView(user, wo))

export const byNewest = (a: WorkOrder, b: WorkOrder) => b.createdAt.localeCompare(a.createdAt)

/** Prioridade primeiro; dentro da mesma prioridade, a mais antiga antes. */
export const byPriority = (a: WorkOrder, b: WorkOrder) =>
  PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.createdAt.localeCompare(b.createdAt)

export const isActive = (wo: WorkOrder) => !isFinal(wo.status)

export const concludedAt = (wo: WorkOrder) => wo.events.findLast((e) => e.type === 'concluida')?.at ?? null

export function isToday(iso: string | null) {
  if (!iso) return false
  const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' })
  return fmt.format(new Date(iso)) === fmt.format(new Date())
}
