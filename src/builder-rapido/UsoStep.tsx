import { useBuilderRapido, type UsoPrincipal } from '../context/BuilderRapidoContext'
import { AyudaContextual } from './AyudaContextual'

const USOS: {
  valor: UsoPrincipal
  label: string
  icon: string
  descripcion: string
  implicacion: string
}[] = [
  {
    valor: 'gaming',
    label: 'Gaming',
    icon: 'sports_esports',
    descripcion: 'Jugar con buena fluidez',
    implicacion: 'En simple: la placa de video se lleva la mayor parte del presupuesto.',
  },
  {
    valor: 'oficina',
    label: 'Trabajo y estudio',
    icon: 'business_center',
    descripcion: 'Navegador, planillas, documentos y videollamadas',
    implicacion: 'En simple: no necesita una placa de video aparte.',
  },
  {
    valor: 'edicion',
    label: 'Edición de video',
    icon: 'movie',
    descripcion: 'Editar video, fotos o trabajar en 3D',
    implicacion: 'En simple: prioriza procesador, memoria y disco rápido.',
  },
  {
    valor: 'streaming',
    label: 'Streaming',
    icon: 'live_tv',
    descripcion: 'Jugar y transmitir al mismo tiempo',
    implicacion: 'En simple: reparte la potencia entre procesador y placa de video.',
  },
]

export function UsoStep() {
  const { state, setUso } = useBuilderRapido()

  return (
    <div className="wizard-step-content">
      <h2>¿Para qué vas a usar la PC?</h2>
      <p className="wizard-description">
        Elegí la actividad que más tiempo le vas a dedicar. Con eso decidimos en
        qué gastar más y en qué no hace falta gastar.
      </p>

      <div className="uso-grid">
        {USOS.map((uso) => (
          <button
            key={uso.valor}
            type="button"
            className={`uso-card ${state.uso === uso.valor ? 'selected' : ''}`}
            onClick={() => setUso(uso.valor)}
          >
            <span className="material-symbols-outlined uso-icon">{uso.icon}</span>
            <span className="uso-label">{uso.label}</span>
            <span className="uso-descripcion">{uso.descripcion}</span>
            <span className="uso-implicacion">{uso.implicacion}</span>
          </button>
        ))}
      </div>

      <AyudaContextual titulo="¿Y si hago varias cosas?">
        <p>
          Elegí la que más tiempo te lleve. Por ejemplo, si trabajás y también
          jugás, pero jugás más, elegí Gaming. No hace falta que sea perfecto:
          después podés cambiar piezas en el resumen final.
        </p>
      </AyudaContextual>
    </div>
  )
}
