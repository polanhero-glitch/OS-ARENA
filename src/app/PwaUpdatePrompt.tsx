import { useRegisterSW } from 'virtual:pwa-register/react'

/**
 * Avisa quando há uma versão nova do app. A troca só acontece quando o usuário aceita,
 * para não recarregar a tela no meio de um registro. Fica na raiz: aparece também no login.
 */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  return needRefresh ? (
    <div className="toasts" style={{ pointerEvents: 'auto' }}>
      <div className="toast" role="status" aria-live="polite" data-testid="pwa-update">
        <p>Nova versão disponível.</p>
        <p style={{ fontWeight: 400, opacity: 0.85 }}>Salve o que estiver preenchendo antes de atualizar.</p>
        <div className="btn-row" style={{ marginTop: 8 }}>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => updateServiceWorker(true)}>
            Atualizar agora
          </button>
          <button type="button" className="btn btn--ghost btn--sm" style={{ color: '#fff' }} onClick={() => setNeedRefresh(false)}>
            Depois
          </button>
        </div>
      </div>
    </div>
  ) : null
}
