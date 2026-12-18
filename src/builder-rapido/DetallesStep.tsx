import { useBuilderRapido, type Prioridad } from '../context/BuilderRapidoContext'
import { AyudaContextual } from './AyudaContextual'
import { Termino } from './Termino'

const PRIORIDADES: { valor: Prioridad; label: string; descripcion: string }[] = [
  {
    valor: 'rendimiento',
    label: 'Máxima velocidad',
    descripcion: 'La PC más rápida posible, aunque haga algo de ruido.',
  },
  {
    valor: 'equilibrio',
    label: 'Equilibrio',
    descripcion: 'Buena velocidad sin que suene molesta.',
  },
  {
    valor: 'silencio',
    label: 'Silencio',
    descripcion: 'Lo más silenciosa posible. Priorizamos una fuente eficiente y de buena calidad.',
  },
]

export function DetallesStep() {
  const { state, setDetalles } = useBuilderRapido()
  const { detalles } = state

  return (
    <div className="wizard-step-content">
      <h2>Extras (opcional)</h2>
      <p className="wizard-description">
        Nada de esto es obligatorio. Si no estás seguro, dejalo como está: la PC
        funciona igual.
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
                <strong>RGB / Iluminación</strong>
                <small>
                  Luces de colores en el gabinete y el cooler. No cambia la
                  velocidad, solo la estética.
                </small>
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
                <small>
                  La PC se conecta a internet sin cable. Si no lo marcás, se
                  conecta por cable de red.
                </small>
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
                <strong>
                  <Termino definicion="Subir la velocidad del procesador más allá de lo que trae de fábrica. Requiere una pieza preparada y conocimientos para configurarla.">
                    Overclock
                  </Termino>
                </strong>
                <small>
                  Solo si vas a configurarlo vos. Si no sabés qué es, dejalo
                  apagado.
                </small>
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="detalles-section">
        <h3>¿Qué te importa más?</h3>
        <div className="prioridad-grid">
          {PRIORIDADES.map((p) => (
            <button
              key={p.valor}
              type="button"
              className={`prioridad-card ${detalles.prioridad === p.valor ? 'selected' : ''}`}
              onClick={() => setDetalles({ prioridad: p.valor })}
            >
              <span className="prioridad-label">{p.label}</span>
              <span className="prioridad-descripcion">{p.descripcion}</span>
            </button>
          ))}
        </div>
      </div>

      <AyudaContextual titulo="¿Qué es el overclock y el RGB?">
        <p>
          <strong>Overclock</strong> es subir la velocidad del procesador más
          allá de lo que trae de fábrica. Puede dar un poco más de rendimiento,
          pero requiere una pieza preparada y conocimientos para configurarla.
        </p>
        <p>
          <strong>RGB</strong> son las luces de colores. Se ven lindas, pero no
          hacen que la PC sea más rápida.
        </p>
      </AyudaContextual>
    </div>
  )
}
