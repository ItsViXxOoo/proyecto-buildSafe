import { useBuilderRapido } from '../context/BuilderRapidoContext'
import { AyudaContextual } from '../components/AyudaContextual'
import { AYUDA_RESOLUCION, RESOLUCIONES_MONITOR } from '../lib/resoluciones'

export function ResolucionStep() {
  const { state, setResolucion } = useBuilderRapido()
  const esOficina = state.uso === 'oficina'

  return (
    <div className="wizard-step-content">
      <h2>¿Qué resolución tiene tu monitor?</h2>
      <p className="wizard-description">
        La resolución indica cuántos píxeles forman la imagen. Cuantos más
        píxeles tiene, más detalle puede mostrar y más trabaja la placa de video al jugar.
      </p>

      {esOficina && (
        <div className="aviso-inline">
          <span className="material-symbols-outlined" aria-hidden="true">info</span>
          <p>
            En Trabajo y estudio, esta elección se guarda en el resumen.
            La recomendación de piezas es la misma para los tres monitores.
          </p>
        </div>
      )}

      <div className="resolucion-grid" role="group" aria-label="Resolución del monitor">
        {RESOLUCIONES_MONITOR.map((res) => (
          <button
            key={res.valor}
            type="button"
            className={`resolucion-card ${state.resolucion === res.valor ? 'selected' : ''}`}
            aria-pressed={state.resolucion === res.valor}
            onClick={() => setResolucion(res.valor)}
          >
            <span className="material-symbols-outlined resolucion-icon" aria-hidden="true">monitor</span>
            <span className="resolucion-label">{res.nombre}</span>
            <span className="resolucion-descripcion">{res.pixeles} píxeles</span>
            <span className="resolucion-rendimiento">{res.detalle}</span>
            {state.resolucion === res.valor && (
              <span className="material-symbols-outlined resolucion-seleccion" aria-hidden="true">
                check_circle
              </span>
            )}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="resolucion-no-se"
        onClick={() => setResolucion('1080p')}
      >
        <span className="material-symbols-outlined" aria-hidden="true">help</span>
        No lo sé, usar Full HD
      </button>

      <AyudaContextual titulo="¿Dónde encuentro la resolución de mi monitor?">
        <p>{AYUDA_RESOLUCION}</p>
      </AyudaContextual>
    </div>
  )
}
