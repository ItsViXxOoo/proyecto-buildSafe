import { useRef, useState } from 'react'
import type { Resolucion, UsoPrincipal } from '../lib/recomendacion-core'
import { fmtPrecio } from '../lib/formato'
import { useFocoModal } from '../lib/useFocoModal'

export interface InputAutoCompletar {
  presupuesto: number
  uso: UsoPrincipal
  resolucion: Resolucion
}

const USOS: { valor: UsoPrincipal; label: string; icono: string; detalle: string }[] = [
  { valor: 'gaming', label: 'Gaming', icono: 'sports_esports', detalle: 'FPS y gráficos' },
  { valor: 'oficina', label: 'Oficina', icono: 'work', detalle: 'Productividad' },
  { valor: 'edicion', label: 'Edición', icono: 'movie_edit', detalle: 'Video y 3D' },
  { valor: 'streaming', label: 'Streaming', icono: 'podcasts', detalle: 'Jugar y emitir' },
]

const RESOLUCIONES: { valor: Resolucion; label: string }[] = [
  { valor: '1080p', label: '1080p' },
  { valor: '1440p', label: '1440p' },
  { valor: '4k', label: '4K' },
]

const PRESETS = [700, 1000, 1500, 2500]

interface Props {
  onCerrar: () => void
  onAplicar: (input: InputAutoCompletar) => void
  error: string | null
}

/**
 * Mini-modal del Modo Avanzado: pide presupuesto + uso y reutiliza el motor
 * determinista del Modo Rápido (`buildRecomendacion`) para prellenar la selección.
 */
export function ModalAutoCompletar({ onCerrar, onAplicar, error }: Props) {
  const [presupuesto, setPresupuesto] = useState(1200)
  const [uso, setUso] = useState<UsoPrincipal>('gaming')
  const [resolucion, setResolucion] = useState<Resolucion>('1440p')
  const ref = useRef<HTMLDivElement>(null)
  useFocoModal(true, ref, onCerrar)

  const valido = Number.isFinite(presupuesto) && presupuesto >= 200

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Auto-completar sugerencias"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
    >
      <div className="modal-card avanzado-modal-auto" ref={ref} tabIndex={-1}>
        <div className="modal-header">
          <div>
            <h3>Auto-completar sugerencias</h3>
            <p>Partimos de una build recomendada y luego puedes ajustar cada pieza.</p>
          </div>
          <button type="button" className="modal-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="avanzado-modal-body">
          <label className="avanzado-field">
            <span className="avanzado-field-label">Presupuesto (USD)</span>
            <div className="avanzado-presupuesto">
              <span>US$</span>
              <input
                type="number"
                min={200}
                step={50}
                value={presupuesto}
                onChange={(e) => setPresupuesto(Number(e.target.value))}
                autoFocus
              />
            </div>
            <div className="avanzado-presets">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`avanzado-preset${presupuesto === p ? ' activo' : ''}`}
                  onClick={() => setPresupuesto(p)}
                >
                  {fmtPrecio(p)}
                </button>
              ))}
            </div>
          </label>

          <div className="avanzado-field">
            <span className="avanzado-field-label">Uso principal</span>
            <div className="avanzado-usos">
              {USOS.map((u) => (
                <button
                  key={u.valor}
                  type="button"
                  className={`avanzado-uso${uso === u.valor ? ' activo' : ''}`}
                  onClick={() => setUso(u.valor)}
                >
                  <span className="material-symbols-outlined">{u.icono}</span>
                  <strong>{u.label}</strong>
                  <small>{u.detalle}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="avanzado-field">
            <span className="avanzado-field-label">Resolución objetivo</span>
            <div className="avanzado-resoluciones">
              {RESOLUCIONES.map((r) => (
                <button
                  key={r.valor}
                  type="button"
                  className={`avanzado-resolucion${resolucion === r.valor ? ' activo' : ''}`}
                  onClick={() => setResolucion(r.valor)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="avanzado-modal-error">
              <span className="material-symbols-outlined">error</span>
              <p>{error}</p>
            </div>
          )}
        </div>

        <div className="avanzado-modal-footer">
          <button type="button" className="avanzado-btn avanzado-btn-ghost" onClick={onCerrar}>
            Cancelar
          </button>
          <button
            type="button"
            className="avanzado-btn avanzado-btn-primario"
            disabled={!valido}
            onClick={() => onAplicar({ presupuesto, uso, resolucion })}
          >
            <span className="material-symbols-outlined">magic_button</span>
            Generar sugerencias
          </button>
        </div>
      </div>
    </div>
  )
}
