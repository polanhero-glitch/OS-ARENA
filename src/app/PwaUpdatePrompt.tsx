import { useRegisterSW } from 'virtual:pwa-register/react'

/** Avisa quando há uma versão nova do app; a atualização só acontece quando o usuário aceita. */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  return needRefresh ? (
    <div className="toasts" style={{ pointerEvents: 'auto' }}>
      <div className="toast" role="status">
        <p>Nova versão disponível.</p>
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
