import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { IconoInterfaz } from '../components/IconoInterfaz'

const ejemplos = [
  {
    id: 'compatible',
    tab: 'Coinciden',
    icono: 'check_circle',
    titulo: 'Socket compatible',
    detalle: 'Los dos componentes declaran el mismo tipo de conector.',
    valores: [
      ['Socket del procesador', 'AM5'],
      ['Socket de la placa madre', 'AM5'],
    ],
  },
  {
    id: 'incompatible',
    tab: 'No encajan',
    icono: 'cancel',
    titulo: 'Tipos de memoria distintos',
    detalle: 'Elige memoria del tipo que admite la placa madre.',
    valores: [
      ['Memoria seleccionada', 'DDR4'],
      ['Memoria que admite la placa', 'DDR5'],
    ],
  },
  {
    id: 'pendiente',
    tab: 'Faltan datos',
    icono: 'info',
    titulo: 'Espacio por confirmar',
    detalle: 'Consulta la ficha del gabinete para confirmar que admite el largo de la tarjeta.',
    valores: [
      ['Largo de la tarjeta gráfica', '310 mm'],
      ['Espacio máximo del gabinete', 'Sin dato'],
    ],
  },
] as const

export function HomeCompatibilityDemo() {
  const [activo, setActivo] = useState(0)
  const botones = useRef<(HTMLButtonElement | null)[]>([])

  function alPulsar(e: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const ultimo = ejemplos.length - 1
    const destinos: Record<string, number> = {
      ArrowLeft: indice === 0 ? ultimo : indice - 1,
      ArrowRight: indice === ultimo ? 0 : indice + 1,
      Home: 0,
      End: ultimo,
    }
    const siguiente = destinos[e.key]
    if (siguiente === undefined) return
    e.preventDefault()
    setActivo(siguiente)
    botones.current[siguiente]?.focus()
  }

  return (
    <section className="home-wrap home-seccion" aria-labelledby="demostracion">
      <div className="home-demo">
        <div className="home-demo-texto">
          <h2 id="demostracion" tabIndex={-1}>Cómo leer un aviso de compatibilidad</h2>
          <p>Prueba los tres ejemplos. Cada estado te ayuda a decidir si puedes seguir, cambiar una pieza o confirmar sus medidas.</p>
          <Link className="home-enlace" to="/builder-avanzado">
            Abrir el Modo Avanzado
            <IconoInterfaz nombre="arrow_forward" />
          </Link>
        </div>
        <div className="home-demo-interactivo">
          <div
            role="tablist"
            aria-label="Ejemplos de compatibilidad"
            className="home-demo-tabs"
            style={{ '--home-tab': activo } as CSSProperties}
          >
            {ejemplos.map(({ id, tab }, indice) => (
              <button
                key={id}
                ref={(boton) => { botones.current[indice] = boton }}
                type="button"
                role="tab"
                id={`home-tab-${id}`}
                aria-controls={`home-panel-${id}`}
                aria-selected={activo === indice}
                tabIndex={activo === indice ? 0 : -1}
                onClick={() => setActivo(indice)}
                onKeyDown={(e) => alPulsar(e, indice)}
              >
                {tab}
              </button>
            ))}
          </div>

          {ejemplos.map(({ id, icono, titulo, detalle, valores }, indice) => (
            <div
              key={id}
              id={`home-panel-${id}`}
              className={`home-demo-panel home-demo-panel--${id}`}
              role="tabpanel"
              aria-labelledby={`home-tab-${id}`}
              hidden={indice !== activo}
              tabIndex={0}
            >
              <h3>
                <IconoInterfaz nombre={icono} />
                {titulo}
              </h3>
              <dl>
                {valores.map(([label, valor]) => (
                  <div key={label}><dt>{label}</dt><dd>{valor}</dd></div>
                ))}
              </dl>
              <p>{detalle}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
