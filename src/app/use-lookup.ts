import { useDemo } from './demo-store'

/** Resolve ids em nomes legíveis (setor, categoria, local, usuário). */
export function useLookup() {
  const { state } = useDemo()
  const find = (list: { id: string; name: string }[], id: string | null) =>
    list.find((item) => item.id === id)?.name ?? '—'
  return {
    sector: (id: string | null) => find(state.sectors, id),
    category: (id: string) => find(state.categories, id),
    location: (id: string) => find(state.locations, id),
    user: (id: string) => find(state.users, id),
  }
}
