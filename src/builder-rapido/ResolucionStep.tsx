import { useBuilderRapido, type Resolucion } from '../context/BuilderRapidoContext'
import { AyudaContextual } from './AyudaContextual'

const RESOLUCIONES: {
  valor: Resolucion
  label: string
  descripcion: string
  rendimiento: string
}[] = [
  {
    valor: '1080p',
    label: 'Monitor común (Full HD)',
    descripcion: '1920 x 1080 píxeles',
    rendimiento: 'Se ve bien y es más fácil de mover',
  },
  {
    valor: '1440p',
    label: 'Monitor 2K',
    descripcion: '2560 x 1440 píxeles',
    rendimiento: 'Pide una placa de video más potente',
  },
  {
    valor: '4k',
    label: 'Monitor 4K',
    descripcion: '3840 x 2160 píxeles',
    rendimiento: 'Solo si ya tenés un monitor 4K',
  },
]

export function ResolucionStep() {
  const { state, setResolucion } = useBuilderRapido()
  const esOficina = state.uso === 'oficina'

  return (
    <div className="wizard-step-content">
      <h2>¿Qué monitor vas a usar?</h2>
      <p className="wizard-description">
        La resolución es la nitidez de la imagen. Cuanto más alta, más potencia
        necesita la PC para mover los juegos.
      </p>

      {esOficina && (
        <div className="aviso-inline">
          <span className="material-symbols-outlined" aria-hidden="true">info</span>
          <p>
            Para trabajo y estudio esta elección <strong>no cambia las piezas</strong>.
            Igual guardamos tu respuesta para el resumen.
          </p>
        </div>
      )}

      <div className="resolucion-grid">
        {RESOLUCIONES.map((res) => (
          <button
            key={res.valor}
            type="button"
            className={`resolucion-card ${state.resolucion === res.valor ? 'selected' : ''}`}
            onClick={() => setResolucion(res.valor)}
          >
            <span className="material-symbols-outlined resolucion-icon">monitor</span>
            <span className="resolucion-label">{res.label}</span>
            <span className="resolucion-descripcion">{res.descripcion}</span>
            <span className="resolucion-rendimiento">{res.rendimiento}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="resolucion-no-se"
        onClick={() => setResolucion('1080p')}
      >
        <span className="material-symbols-outlined" aria-hidden="true">help</span>
        No sé qué monitor tengo — usar Full HD
      </button>

      <AyudaContextual titulo="¿Cómo sé qué monitor tengo?">
        <p>
          Mirá la caja o la etiqueta del monitor. Si dice <strong>1920 x 1080</strong>{' '}
          es Full HD; si dice <strong>2560 x 1440</strong> es 2K; y si dice{' '}
          <strong>3840 x 2160</strong> es 4K.
        </p>
        <p>
          Si no lo encontrás, elegí Full HD: es la opción más común y la que
          funciona bien en la mayoría de los monitores.
        </p>
      </AyudaContextual>
    </div>
  )
}
