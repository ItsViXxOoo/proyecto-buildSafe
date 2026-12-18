import { useNavigate } from 'react-router-dom'
import { useBuilderRapido } from '../context/BuilderRapidoContext'
import { fmtPrecio } from '../lib/formato'
import { PRIORIDAD_LABELS, RESOLUCION_LABELS, USO_LABELS } from './contenido'

/**
 * Resumen persistente de lo elegido. Cada chip vuelve al paso que corresponde
 * para cambiar la respuesta sin tener que retroceder de a un paso.
 */
export function ResumenElecciones() {
  const { state } = useBuilderRapido()
  const navigate = useNavigate()

  if (state.presupuesto === null) return null

  const extras = [
    state.detalles.rgb ? 'RGB' : null,
    state.detalles.wifi ? 'WiFi' : null,
    state.detalles.overclock ? 'Overclock' : null,
  ].filter((x): x is string => Boolean(x))

  const chips = [
    {
      key: 'presupuesto',
      label: 'Presupuesto',
      valor: fmtPrecio(state.presupuesto),
      path: 'presupuesto',
    },
    state.uso
      ? {
          key: 'uso',
          label: 'Para qué',
          valor: USO_LABELS[state.uso] ?? state.uso,
          path: 'uso',
        }
      : null,
    state.resolucion
      ? {
          key: 'resolucion',
          label: 'Monitor',
          valor: RESOLUCION_LABELS[state.resolucion] ?? state.resolucion,
          path: 'resolucion',
        }
      : null,
    state.resolucion
      ? {
          key: 'extras',
          label: 'Extras',
          valor: extras.length > 0 ? extras.join(' · ') : 'Sin extras',
          path: 'detalles',
        }
      : null,
    state.resolucion
      ? {
          key: 'prioridad',
          label: 'Prioridad',
          valor: PRIORIDAD_LABELS[state.detalles.prioridad] ?? state.detalles.prioridad,
          path: 'detalles',
        }
      : null,
  ].filter((c): c is { key: string; label: string; valor: string; path: string } => Boolean(c))

  return (
    <div className="resumen-elecciones" aria-label="Tus elecciones">
      <span className="resumen-elecciones-titulo">Tus elecciones:</span>
      <div className="resumen-elecciones-chips">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="resumen-chip"
            onClick={() => navigate(chip.path)}
            title={`Cambiar ${chip.label.toLowerCase()}`}
          >
            <span className="resumen-chip-label">{chip.label}</span>
            <span className="resumen-chip-valor">{chip.valor}</span>
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
