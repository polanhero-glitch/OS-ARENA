import { useState } from 'react'

/**
 * Mostra a senha temporária uma única vez. Ela fica só na memória desta tela: não é salva no
 * navegador nem enviada a outro lugar. O gestor repassa pessoalmente; no primeiro acesso a troca é obrigatória.
 */
export function TemporaryPassword({ email, password, onDone }: { email?: string; password: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="form" role="status" aria-live="polite">
      <p className="banner banner--info">
        Anote e entregue pessoalmente. Esta senha não será mostrada de novo. No primeiro acesso, a pessoa precisa
        trocá-la.
      </p>
      {email ? (
        <p>
          <span className="label">E-mail de acesso</span>
          <br />
          <strong data-testid="temp-email">{email}</strong>
        </p>
      ) : null}
      <p>
        <span className="label">Senha temporária</span>
        <br />
        <code data-testid="temp-password" style={{ fontSize: '1.15rem', userSelect: 'all' }}>
          {password}
        </code>
      </p>
      <div className="btn-row">
        <button type="button" className="btn btn--secondary" onClick={() => void copy()}>
          {copied ? 'Copiada' : 'Copiar senha'}
        </button>
        <button type="button" className="btn btn--primary" onClick={onDone}>
          Concluir
        </button>
      </div>
    </div>
  )
}
