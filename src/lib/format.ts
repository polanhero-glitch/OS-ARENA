import type { EventType, Priority, Status } from '../types/domain'

export const STATUS_LABEL: Record<Status, string> = {
  aberta: 'Aberta',
  em_andamento: 'Em andamento',
  pausada: 'Pausada',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
}

export const STATUS_ORDER: Status[] = ['aberta', 'em_andamento', 'pausada', 'concluida', 'cancelada']

export const PRIORITY_LABEL: Record<Priority, string> = {
  urgente: 'Urgente',
  alta: 'Alta',
  normal: 'Normal',
  baixa: 'Baixa',
}

export const PRIORITY_ORDER: Priority[] = ['urgente', 'alta', 'normal', 'baixa']

export const PRIORITY_RANK: Record<Priority, number> = { urgente: 0, alta: 1, normal: 2, baixa: 3 }

export const EVENT_LABEL: Record<EventType, string> = {
  criada: 'OS aberta',
  iniciada: 'Execução iniciada',
  pausada: 'Execução pausada',
  retomada: 'Execução retomada',
  concluida: 'OS concluída',
  cancelada: 'OS cancelada',
  reaberta: 'OS reaberta',
  setor_alterado: 'Setor alterado',
}

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

const dateOnly = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
})

const relative = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

export const formatDate = (iso: string) => dateOnly.format(new Date(iso))

/** Idade da OS em texto curto: "há 3 horas", "ontem". */
export function formatAge(iso: string, now = Date.now()) {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

const numberFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
export const formatNumber = (n: number) => numberFmt.format(n)

export const firstName = (name: string) => name.split(' ')[0]

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
