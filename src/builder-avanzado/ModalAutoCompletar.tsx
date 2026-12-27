import { useRef, useState } from 'react'
import type { Resolucion, UsoPrincipal } from '../lib/recomendacion-core'
import { fmtPrecio } from '../lib/formato'
import { useFocoModal } from '../lib/useFocoModal'
import { AyudaContextual } from '../components/AyudaContextual'
import { AYUDA_RESOLUCION, RESOLUCIONES_MONITOR } from '../lib/resoluciones'

export interface InputAutoCompletar {
  presupuesto: number
  uso: UsoPrincipal
  resolucion: Resolucion
}

const USOS: { valor: UsoPrincipal; label: string; icono: string; detalle: string }[] = [
  { valor: 'gaming', label: 'Gaming', icono: 'sports_esports', detalle: 'FPS y gráficos' },
  { valor: 'oficina', label: 'Oficina', icono: 'work', detalle: 'Productividad' },
  { valor: 'edicion', label: 'Edición', icono: 'movie_edit', detalle: 'Video y 3D' },
  { valor: 'streaming', label: 'Transmisión en vivo', icono: 'podcasts', detalle: 'Jugar y transmitir en directo' },
]

const PRESETS = [700, 1000, 1500, 2500]

interface Props {
  onCerrar: () => void
  onAplicar: (input: InputAutoCompletar) => void
  error: string | null
  tieneSeleccion: boolean
}

/**
 * Mini-modal del Modo Avanzado: pide presupuesto + uso y reutiliza el motor
 * determinista del Modo Rápido (`buildRecomendacion`) para prellenar la selección.
 */
export function ModalAutoCompletar({ onCerrar, onAplicar, error, tieneSeleccion }: Props) {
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
      aria-labelledby="auto-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
    >
      <div className="modal-card avanzado-modal-auto" ref={ref} tabIndex={-1}>
        <div className="modal-header">
          <div>
            <h3 id="auto-titulo">Sugerir componentes</h3>
            <p>Elige un presupuesto y un uso para completar el armado con piezas sugeridas.</p>
          </div>
          <button type="button" className="modal-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="avanzado-modal-body">
          <div className="avanzado-field">
            <label className="avanzado-field-label" htmlFor="auto-presupuesto">
              Presupuesto (USD)
            </label>
            <div className="avanzado-presupuesto">
              <span>US$</span>
              <input
                id="auto-presupuesto"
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
          </div>

          <div className="avanzado-field">
            <span className="avanzado-field-label">Uso principal</span>
            <div className="avanzado-usos">
              {USOS.map((u) => (
                <button
                  key={u.valor}
                  type="button"
                  className={`avanzado-uso${uso === u.valor ? ' activo' : ''}`}
                  aria-pressed={uso === u.valor}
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
            <span className="avanzado-field-label" id="auto-resolucion">Resolución del monitor</span>
            <p className="avanzado-field-ayuda">
              {uso === 'oficina'
                ? 'Para oficina, la sugerencia de piezas es la misma con las tres resoluciones.'
                : 'Cuantos más píxeles tiene tu monitor, más potencia gráfica puede necesitar.'}
            </p>
            <div className="avanzado-resoluciones" role="group" aria-labelledby="auto-resolucion">
              {RESOLUCIONES_MONITOR.map((r) => (
                <button
                  key={r.valor}
                  type="button"
                  className={`avanzado-resolucion${resolucion === r.valor ? ' activo' : ''}`}
                  aria-pressed={resolucion === r.valor}
                  onClick={() => setResolucion(r.valor)}
                >
                  {r.nombre}
                  <small>{r.pixeles}</small>
                </button>
              ))}
            </div>
            <AyudaContextual titulo="¿Dónde encuentro la resolución de mi monitor?">
              <p>{AYUDA_RESOLUCION}</p>
            </AyudaContextual>
          </div>

          {error && (
            <div className="avanzado-modal-error" role="alert">
              <span className="material-symbols-outlined">error</span>
              <p>{error}</p>
            </div>
          )}
          {tieneSeleccion && (
            <p className="avanzado-field-ayuda">
              Al aplicar las sugerencias se reemplazarán las piezas que elegiste en este armado.
            </p>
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
            Aplicar sugerencias
          </button>
        </div>
      </div>
    </div>
  )
}
