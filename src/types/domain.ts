// Tipos de domínio do protótipo. Espelham o modelo conceitual (docs/06),
// mas aqui são apenas dados fictícios em memória — sem banco real.

export type Role = 'gestor' | 'funcionario'

export type Status = 'aberta' | 'em_andamento' | 'pausada' | 'concluida' | 'cancelada'

export type Priority = 'urgente' | 'alta' | 'normal' | 'baixa'

export type SafetyAnswer = 'sim' | 'nao_se_aplica' | null

export interface CatalogItem {
  id: string
  name: string
  active: boolean
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  /** Funcionário pertence a exatamente um setor; gestor pode ficar sem setor. */
  sectorId: string | null
  active: boolean
}

export interface Material {
  id: string
  description: string
  unit: string
  quantity: number
  addedBy: string
}

export interface Photo {
  id: string
  url: string
  name: string
  addedBy: string
  at: string
}

export type EventType =
  | 'criada'
  | 'iniciada'
  | 'pausada'
  | 'retomada'
  | 'concluida'
  | 'cancelada'
  | 'reaberta'
  | 'setor_alterado'

export interface WoEvent {
  id: string
  type: EventType
  at: string
  by: string
  note?: string
}

export interface Safety {
  risks: string
  precautions: string
  epi: SafetyAnswer
  area: SafetyAnswer
  loto: SafetyAnswer
}

export interface WorkOrder {
  id: string
  code: string
  title: string
  description: string
  categoryId: string
  sectorId: string
  locationId: string
  locationDetail: string
  priority: Priority
  status: Status
  requiresSafety: boolean
  safety: Safety
  diagnosis: string
  notes: string
  executionSummary: string
  materials: Material[]
  photos: Photo[]
  participantIds: string[]
  events: WoEvent[]
  createdAt: string
  createdBy: string
  version: number
}
