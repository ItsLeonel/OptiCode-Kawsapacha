import { useEffect, useRef } from 'react'
import { INFORMATION_SOURCES } from '../legal/legal-documents'
import './sources-modal.css'

interface SourcesModalProps {
  onClose: () => void
}

/** Modal accesible con las fuentes verificables del proyecto Kawsapacha V2. */
export default function SourcesModal({ onClose }: SourcesModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeButtonRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="kp-sources-backdrop"
      role="presentation"
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="kp-sources-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kp-sources-title"
      >
        <header className="kp-sources-header">
          <div>
            <h2 id="kp-sources-title">📚 Fuentes de información y referencias</h2>
            <p>Trazabilidad técnica, botánica, normativa y cartográfica de Kawsapacha</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="kp-sources-close"
            onClick={onClose}
            aria-label="Cerrar fuentes de información"
          >
            ×
          </button>
        </header>

        <div className="kp-sources-body">
          {INFORMATION_SOURCES.map(source => (
            <article className="kp-sources-card" key={source.id}>
              <span className="kp-sources-category">{source.category}</span>
              <h3>{source.title}</h3>
              <p className="kp-sources-citation">{source.citation}</p>
              <p className="kp-sources-detail">{source.detail}</p>
            </article>
          ))}
        </div>

        <footer className="kp-sources-footer">
          <button type="button" className="kp-sources-btn" onClick={onClose}>
            Entendido
          </button>
        </footer>
      </div>
    </div>
  )
}
