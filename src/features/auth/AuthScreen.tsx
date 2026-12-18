import type { ReactNode } from 'react'

/** Moldura das telas fora da área interna (login, troca de senha, bloqueio). */
export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <main className="login">
      <div className="login__card">
        <div className="brand">
          <img src="/favicon.svg" alt="" width={48} height={48} />
          <div>
            <h1 className="brand__name">OS ARENA</h1>
            <p className="brand__tag">Ordens de serviço da manutenção</p>
          </div>
        </div>
        {children}
      </div>
    </main>
  )
}
