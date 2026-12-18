import { useEffect, useState, useSyncExternalStore } from 'react'

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

/** Indica se o navegador está online. Sem conexão, o app bloqueia gravações (V1 é online-first). */
export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
}

/** Simula o tempo de carregamento de uma tela para exibir o estado "carregando" do protótipo. */
export function useSimulatedLoad(ms = 350) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), ms)
    return () => window.clearTimeout(timer)
  }, [ms])
  return ready
}
