import type { ReactNode } from 'react'
import { OfflineNotice } from '../../components/ui'
import { useOnline } from '../../lib/hooks'

/** Moldura das telas fora da área interna (login, troca de senha, bloqueio). */
export function AuthScreen({ children }: { children: ReactNode }) {
  const online = useOnline()
  return (
    <main className="login">
      <div className="login__card">
        <div className="brand">
          <img src="/favicon.svg" alt="" width={48} height={48} />
          <div>
            <h1 className="brand__name" translate="no">
              OS ARENA
            </h1>
            <p className="brand__tag">Ordens de serviço da manutenção</p>
          </div>
        </div>
        <OfflineNotice online={online} message="Sem conexão — o app precisa de internet para entrar e salvar." />
        {children}
      </div>
    </main>
  )
}
