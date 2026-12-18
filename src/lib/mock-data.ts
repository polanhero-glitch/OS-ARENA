// Dados 100% fictícios para o protótipo navegável (Etapa 2).
// Nomes de setores, categorias e locais são exemplos: os reais estão pendentes (docs/16).
import type { CatalogItem, Priority, Safety, Status, User, WoEvent, WorkOrder } from '../types/domain'

export const sectors: CatalogItem[] = [
  { id: 's-ele', name: 'Elétrica', active: true },
  { id: 's-hid', name: 'Hidráulica', active: true },
  { id: 's-cli', name: 'Climatização', active: true },
  { id: 's-pre', name: 'Predial', active: true },
]

export const categories: CatalogItem[] = [
  { id: 'c-ilu', name: 'Iluminação', active: true },
  { id: 'c-ele', name: 'Instalação elétrica', active: true },
  { id: 'c-vaz', name: 'Vazamento', active: true },
  { id: 'c-ar', name: 'Ar-condicionado', active: true },
  { id: 'c-pin', name: 'Pintura e acabamento', active: true },
  { id: 'c-est', name: 'Estrutura e serralheria', active: true },
]

export const locations: CatalogItem[] = [
  { id: 'l-arn', name: 'Arquibancada norte', active: true },
  { id: 'l-ars', name: 'Arquibancada sul', active: true },
  { id: 'l-vm', name: 'Vestiário mandante', active: true },
  { id: 'l-vv', name: 'Vestiário visitante', active: true },
  { id: 'l-cam', name: 'Camarotes', active: true },
  { id: 'l-ali', name: 'Praça de alimentação', active: true },
  { id: 'l-maq', name: 'Casa de máquinas', active: true },
  { id: 'l-est', name: 'Estacionamento', active: true },
]

export const users: User[] = [
  { id: 'u-ana', name: 'Ana Ribeiro', email: 'ana.gestora@exemplo.invalid', role: 'gestor', sectorId: null, active: true },
  { id: 'u-car', name: 'Carlos Menezes', email: 'carlos.gestor@exemplo.invalid', role: 'gestor', sectorId: null, active: true },
  { id: 'u-bru', name: 'Bruno Lima', email: 'bruno@exemplo.invalid', role: 'funcionario', sectorId: 's-ele', active: true },
  { id: 'u-die', name: 'Diego Souza', email: 'diego@exemplo.invalid', role: 'funcionario', sectorId: 's-ele', active: true },
  { id: 'u-fer', name: 'Fernanda Costa', email: 'fernanda@exemplo.invalid', role: 'funcionario', sectorId: 's-hid', active: true },
  { id: 'u-raf', name: 'Rafael Torres', email: 'rafael@exemplo.invalid', role: 'funcionario', sectorId: 's-hid', active: true },
  { id: 'u-jul', name: 'Júlia Prado', email: 'julia@exemplo.invalid', role: 'funcionario', sectorId: 's-cli', active: true },
  { id: 'u-lar', name: 'Larissa Melo', email: 'larissa@exemplo.invalid', role: 'funcionario', sectorId: 's-pre', active: true },
]

export const emptySafety = (): Safety => ({ risks: '', precautions: '', epi: null, area: null, loto: null })

const HOUR = 3600_000
const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString()

interface Seed {
  title: string
  description: string
  categoryId: string
  sectorId: string
  locationId: string
  locationDetail?: string
  priority: Priority
  status: Status
  hoursAgo: number
  createdBy?: string
  participants?: string[]
  requiresSafety?: boolean
  diagnosis?: string
  executionSummary?: string
}

const seeds: Seed[] = [
  { title: 'Refletor apagado na cobertura', description: 'Dois refletores do lado leste não acendem desde o último evento.', categoryId: 'c-ilu', sectorId: 's-ele', locationId: 'l-arn', locationDetail: 'Setor N3, próximo à torre 2', priority: 'urgente', status: 'aberta', hoursAgo: 2, requiresSafety: true },
  { title: 'Disjuntor desarmando na cozinha', description: 'Disjuntor do quadro QD-04 desarma quando as fritadeiras ligam juntas.', categoryId: 'c-ele', sectorId: 's-ele', locationId: 'l-ali', locationDetail: 'Quiosque 7', priority: 'alta', status: 'em_andamento', hoursAgo: 5, participants: ['u-bru'], requiresSafety: true, diagnosis: 'Sobrecarga no circuito das fritadeiras; cabo aquecendo no borne.' },
  { title: 'Tomada sem energia no camarote 12', description: 'Cliente relatou que a tomada ao lado da TV não funciona.', categoryId: 'c-ele', sectorId: 's-ele', locationId: 'l-cam', locationDetail: 'Camarote 12', priority: 'normal', status: 'pausada', hoursAgo: 26, participants: ['u-die'] },
  { title: 'Lâmpadas queimadas no estacionamento', description: 'Quatro postes do bloco B com lâmpadas queimadas.', categoryId: 'c-ilu', sectorId: 's-ele', locationId: 'l-est', locationDetail: 'Bloco B', priority: 'baixa', status: 'concluida', hoursAgo: 50, participants: ['u-bru', 'u-die'], executionSummary: 'Trocadas quatro lâmpadas LED 100 W e testados os relés fotoelétricos.' },
  { title: 'Vazamento no chuveiro 3', description: 'Chuveiro pingando sem parar, mesmo com o registro fechado.', categoryId: 'c-vaz', sectorId: 's-hid', locationId: 'l-vm', priority: 'alta', status: 'aberta', hoursAgo: 4 },
  { title: 'Descarga travada no banheiro feminino', description: 'Válvula de descarga do box 2 não volta.', categoryId: 'c-vaz', sectorId: 's-hid', locationId: 'l-ars', locationDetail: 'Banheiro feminino S2', priority: 'normal', status: 'em_andamento', hoursAgo: 7, participants: ['u-fer'], diagnosis: 'Reparo da válvula com desgaste.' },
  { title: 'Infiltração no teto do vestiário', description: 'Mancha de umidade crescendo acima dos armários.', categoryId: 'c-vaz', sectorId: 's-hid', locationId: 'l-vv', priority: 'alta', status: 'concluida', hoursAgo: 80, participants: ['u-raf', 'u-fer'], executionSummary: 'Substituída conexão de PVC com vazamento na tubulação acima do forro.' },
  { title: 'Ar-condicionado sem gelar', description: 'Split da sala de imprensa ligado, mas sem resfriar.', categoryId: 'c-ar', sectorId: 's-cli', locationId: 'l-cam', locationDetail: 'Sala de imprensa', priority: 'urgente', status: 'aberta', hoursAgo: 1, requiresSafety: true },
  { title: 'Ruído forte na condensadora', description: 'Condensadora 3 fazendo barulho metálico ao partir.', categoryId: 'c-ar', sectorId: 's-cli', locationId: 'l-maq', priority: 'normal', status: 'aberta', hoursAgo: 30 },
  { title: 'Limpeza de filtros dos camarotes', description: 'Filtros dos camarotes 1 a 6 com acúmulo visível de poeira.', categoryId: 'c-ar', sectorId: 's-cli', locationId: 'l-cam', priority: 'baixa', status: 'cancelada', hoursAgo: 120 },
  { title: 'Corrimão solto na escada 4', description: 'Corrimão balançando no lance entre os níveis 1 e 2.', categoryId: 'c-est', sectorId: 's-pre', locationId: 'l-ars', locationDetail: 'Escada 4', priority: 'urgente', status: 'em_andamento', hoursAgo: 3, participants: ['u-lar'], requiresSafety: true },
  { title: 'Retoque de pintura na entrada', description: 'Parede descascada no acesso principal.', categoryId: 'c-pin', sectorId: 's-pre', locationId: 'l-arn', locationDetail: 'Portão A', priority: 'baixa', status: 'aberta', hoursAgo: 72 },
  { title: 'Porta corta-fogo não fecha', description: 'Mola da porta corta-fogo do corredor técnico sem tensão.', categoryId: 'c-est', sectorId: 's-pre', locationId: 'l-maq', priority: 'alta', status: 'concluida', hoursAgo: 6, participants: ['u-lar', 'u-car'], executionSummary: 'Ajustada a mola aérea e lubrificadas as dobradiças; porta fechando sozinha.' },
  { title: 'Quadro de energia sem identificação', description: 'Circuitos do QD-09 sem etiquetas.', categoryId: 'c-ele', sectorId: 's-ele', locationId: 'l-maq', priority: 'baixa', status: 'aberta', hoursAgo: 96 },
]

function buildEvents(seed: Seed, createdAt: string, by: string): WoEvent[] {
  const events: WoEvent[] = [{ id: 'e0', type: 'criada', at: createdAt, by }]
  const doer = seed.participants?.[0]
  const later = (h: number) => new Date(new Date(createdAt).getTime() + h * HOUR).toISOString()
  if (doer && seed.status !== 'aberta' && seed.status !== 'cancelada') {
    events.push({ id: 'e1', type: 'iniciada', at: later(0.5), by: doer })
  }
  if (seed.status === 'pausada' && doer) {
    events.push({ id: 'e2', type: 'pausada', at: later(1.5), by: doer, note: 'Aguardando peça de reposição.' })
  }
  if (seed.status === 'concluida') {
    events.push({ id: 'e3', type: 'concluida', at: later(Math.min(seed.hoursAgo - 0.2, 3)), by: seed.participants?.at(-1) ?? by })
  }
  if (seed.status === 'cancelada') {
    events.push({ id: 'e4', type: 'cancelada', at: later(2), by, note: 'Serviço incluído na revisão do contrato de climatização.' })
  }
  return events
}

export function buildWorkOrders(): WorkOrder[] {
  return seeds.map((seed, i) => {
    const createdAt = ago(seed.hoursAgo)
    const createdBy = seed.createdBy ?? (i % 2 === 0 ? 'u-ana' : 'u-car')
    return {
      id: `wo-${i + 1}`,
      code: `OS-2026-${String(i + 1).padStart(4, '0')}`,
      title: seed.title,
      description: seed.description,
      categoryId: seed.categoryId,
      sectorId: seed.sectorId,
      locationId: seed.locationId,
      locationDetail: seed.locationDetail ?? '',
      priority: seed.priority,
      status: seed.status,
      requiresSafety: seed.requiresSafety ?? false,
      safety: emptySafety(),
      diagnosis: seed.diagnosis ?? '',
      notes: '',
      executionSummary: seed.executionSummary ?? '',
      materials:
        seed.status === 'concluida'
          ? [{ id: `m-${i}`, description: 'Material de reposição (exemplo)', unit: 'un', quantity: 2, addedBy: seed.participants?.[0] ?? createdBy }]
          : [],
      photos: [],
      participantIds: seed.participants ?? [],
      events: buildEvents(seed, createdAt, createdBy),
      createdAt,
      createdBy,
      version: 1,
    }
  })
}
