import { useRef, useState } from 'react'

/**
 * Mostra a senha temporária uma única vez. Ela fica só na memória desta tela: não é salva no
 * navegador nem enviada a outro lugar. O gestor repassa pessoalmente; no primeiro acesso a troca é obrigatória.
 */
export function TemporaryPassword({ email, password, onDone }: { email?: string; password: string; onDone: () => void }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const codeRef = useRef<HTMLElement>(null)

  // Seleciona o texto da senha: usado como cópia de reserva e para facilitar a cópia manual.
  const selectPassword = () => {
    const el = codeRef.current
    const selection = window.getSelection()
    if (!el || !selection) return false
    const range = document.createRange()
    range.selectNodeContents(el)
    selection.removeAllRanges()
    selection.addRange(range)
    return true
  }

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard-unavailable')
      await navigator.clipboard.writeText(password)
      setCopyState('copied')
      return
    } catch {
      // Alguns navegadores e visualizações embutidas bloqueiam a API de área de transferência.
    }
    try {
      if (selectPassword() && document.execCommand('copy')) {
        setCopyState('copied')
        return
      }
    } catch {
      // segue para o aviso abaixo
    }
    selectPassword()
    setCopyState('failed')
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
        <code ref={codeRef} data-testid="temp-password" style={{ fontSize: '1.15rem', userSelect: 'all' }}>
          {password}
        </code>
      </p>
      {copyState === 'failed' ? (
        <p className="form-error" role="alert">
          Este navegador não permitiu copiar. A senha já está selecionada: copie manualmente ou anote.
        </p>
      ) : null}
      <div className="btn-row">
        <button type="button" className="btn btn--secondary" onClick={() => void copy()}>
          {copyState === 'copied' ? 'Senha copiada' : 'Copiar senha'}
        </button>
        <button type="button" className="btn btn--primary" onClick={onDone}>
          Concluir
        </button>
      </div>
    </div>
  )
}
