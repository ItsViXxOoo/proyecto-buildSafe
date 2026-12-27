import { useBuilderRapido, type UsoPrincipal } from '../context/BuilderRapidoContext'
import { AyudaContextual } from '../components/AyudaContextual'

const USOS: {
  valor: UsoPrincipal
  label: string
  icon: string
  descripcion: string
  implicacion: string
}[] = [
  {
    valor: 'gaming',
    label: 'Juegos',
    icon: 'sports_esports',
    descripcion: 'Jugar con buena fluidez',
    implicacion: 'Prioriza la tarjeta gráfica.',
  },
  {
    valor: 'oficina',
    label: 'Trabajo y estudio',
    icon: 'business_center',
    descripcion: 'Navegador, hojas de cálculo, documentos y videollamadas',
    implicacion: 'Prioriza los gráficos integrados.',
  },
  {
    valor: 'edicion',
    label: 'Edición de video',
    icon: 'movie',
    descripcion: 'Editar video, fotos o trabajar en 3D',
    implicacion: 'Prioriza procesador, memoria y almacenamiento.',
  },
  {
    valor: 'streaming',
    label: 'Transmisión en vivo',
    icon: 'live_tv',
    descripcion: 'Jugar y transmitir al mismo tiempo',
    implicacion: 'Equilibra procesador y tarjeta gráfica.',
  },
]

export function UsoStep() {
  const { state, setUso } = useBuilderRapido()

  return (
    <div className="wizard-step-content">
      <h2>¿Para qué vas a usar la PC?</h2>
      <p className="wizard-description">
        Selecciona la actividad principal del equipo. BuildSafe priorizará los componentes más importantes para ese uso.
      </p>

      <div className="uso-grid" role="group" aria-label="Uso principal">
        {USOS.map((uso) => (
          <button
            key={uso.valor}
            type="button"
            className={`uso-card ${state.uso === uso.valor ? 'selected' : ''}`}
            aria-pressed={state.uso === uso.valor}
            onClick={() => setUso(uso.valor)}
          >
            <span className="material-symbols-outlined uso-icon" aria-hidden="true">{uso.icon}</span>
            <span className="uso-label">{uso.label}</span>
            <span className="uso-descripcion">{uso.descripcion}</span>
            <span className="uso-implicacion">{uso.implicacion}</span>
          </button>
        ))}
      </div>

      <AyudaContextual titulo="¿Qué uso elijo si hago varias actividades?">
        <p>
          Elige la actividad a la que dedicas más tiempo. Por ejemplo, si usas el equipo principalmente para jugar, selecciona «Juegos». Puedes cambiar las piezas en el resumen final.
        </p>
      </AyudaContextual>
    </div>
  )
}
