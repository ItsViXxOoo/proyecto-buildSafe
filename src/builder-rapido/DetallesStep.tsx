import { useBuilderRapido, type Prioridad } from '../context/BuilderRapidoContext'
import { AyudaContextual } from '../components/AyudaContextual'

const PRIORIDADES: { valor: Prioridad; label: string; descripcion: string }[] = [
  {
    valor: 'rendimiento',
    label: 'Máxima velocidad',
    descripcion: 'Prioriza el rendimiento de las piezas.',
  },
  {
    valor: 'equilibrio',
    label: 'Equilibrio',
    descripcion: 'Combina rendimiento y eficiencia.',
  },
  {
    valor: 'silencio',
    label: 'Silencio',
    descripcion: 'Prioriza una fuente eficiente.',
  },
]

export function DetallesStep() {
  const { state, setDetalles } = useBuilderRapido()
  const { detalles } = state

  return (
    <div className="wizard-step-content">
      <h2>¿Quieres personalizar tu PC?</h2>
      <p className="wizard-description">
        Este paso es opcional. Puedes seguir con las opciones predeterminadas.
      </p>

      <div className="detalles-section">
        <h3>Características</h3>
        <div className="detalles-toggles">
          <label className="toggle-option">
            <input
              type="checkbox"
              checked={detalles.rgb}
              onChange={(e) => setDetalles({ rgb: e.target.checked })}
            />
            <span className="toggle-content">
              <span className="material-symbols-outlined">light_mode</span>
              <span>
                <strong>Iluminación RGB</strong>
                <small>Agrega luces de colores al equipo.</small>
              </span>
            </span>
          </label>

          <label className="toggle-option">
            <input
              type="checkbox"
              checked={detalles.wifi}
              onChange={(e) => setDetalles({ wifi: e.target.checked })}
            />
            <span className="toggle-content">
              <span className="material-symbols-outlined">wifi</span>
              <span>
                <strong>WiFi integrado</strong>
                <small>Prioriza una placa madre con conexión inalámbrica.</small>
              </span>
            </span>
          </label>

          <label className="toggle-option">
            <input
              type="checkbox"
              checked={detalles.overclock}
              onChange={(e) => setDetalles({ overclock: e.target.checked })}
            />
            <span className="toggle-content">
              <span className="material-symbols-outlined">speed</span>
              <span>
                <strong>Overclock</strong>
                <small>
                  Permite configurar el procesador para que trabaje por encima
                  de sus frecuencias de fábrica.
                </small>
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="detalles-section">
        <h3>¿Qué quieres priorizar?</h3>
        <div className="prioridad-grid" role="group" aria-label="Prioridad de la configuración">
          {PRIORIDADES.map((p) => (
            <button
              key={p.valor}
              type="button"
              className={`prioridad-card ${detalles.prioridad === p.valor ? 'selected' : ''}`}
              aria-pressed={detalles.prioridad === p.valor}
              onClick={() => setDetalles({ prioridad: p.valor })}
            >
              <span className="prioridad-label">{p.label}</span>
              <span className="prioridad-descripcion">{p.descripcion}</span>
            </button>
          ))}
        </div>
      </div>

      <AyudaContextual titulo="¿Cuándo conviene elegir overclock?">
        <p>
          Activa esta opción si planeas ajustar la frecuencia del procesador. BuildSafe buscará un
          procesador desbloqueado dentro de tu presupuesto. El overclock puede
          aumentar el consumo y la temperatura, así que requiere refrigeración adecuada.
        </p>
      </AyudaContextual>
    </div>
  )
}
