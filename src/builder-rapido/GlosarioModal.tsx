import { useEffect } from 'react'
import { GLOSARIO } from './contenido'

/** Glosario accesible desde cualquier paso del Modo Rápido. */
export function GlosarioModal({ onCerrar }: { onCerrar: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCerrar])

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Glosario de términos"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
    >
      <div className="modal-card glosario-card">
        <div className="modal-header">
          <div>
            <h3>Glosario</h3>
            <p>Las palabras que usamos, explicadas simple.</p>
          </div>
          <button
            type="button"
            className="modal-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar glosario"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="glosario-lista">
          {GLOSARIO.map((item) => (
            <div key={item.termino} className="glosario-item">
              <h4>{item.termino}</h4>
              <p>{item.definicion}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
