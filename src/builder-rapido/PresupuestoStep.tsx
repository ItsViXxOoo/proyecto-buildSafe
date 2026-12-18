import { useEffect } from 'react'
import { useBuilderRapido } from '../context/BuilderRapidoContext'
import { fmtPrecio } from '../lib/formato'
import { AyudaContextual } from './AyudaContextual'
import { textoPresupuesto } from './contenido'

const QUICK_PICKS = [
  { label: 'Básica', valor: 500, descripcion: 'Para estudiar, navegar y tareas simples' },
  { label: 'Jugar en Full HD', valor: 1000, descripcion: 'Buena fluidez en un monitor común' },
  { label: 'Jugar en 2K', valor: 1800, descripcion: 'Más detalle en monitores 2K' },
  { label: 'Alta gama / 4K', valor: 3000, descripcion: 'Máximo detalle y edición pesada' },
]

export function PresupuestoStep() {
  const { state, setPresupuesto } = useBuilderRapido()
  const valor = state.presupuesto ?? 1000

  // El slider muestra un valor por defecto; lo registramos para que "Siguiente"
  // no quede deshabilitado sin que la persona entienda por qué.
  useEffect(() => {
    if (state.presupuesto === null) setPresupuesto(valor)
  }, [state.presupuesto, setPresupuesto, valor])

  return (
    <div className="wizard-step-content">
      <h2>¿Cuánto querés gastar en la computadora?</h2>
      <p className="wizard-description">
        Elegí un monto aproximado. Con eso armamos la mejor PC posible sin pasarnos.
      </p>

      <div className="aviso-inline">
        <span className="material-symbols-outlined" aria-hidden="true">info</span>
        <p>
          <strong>El monto es solo para la torre.</strong> No incluye monitor,
          teclado, mouse ni Windows.
        </p>
      </div>

      <div className="presupuesto-slider-container">
        <div className="presupuesto-display">
          <span className="presupuesto-currency">US$</span>
          <input
            type="number"
            className="presupuesto-input"
            value={valor}
            min={300}
            max={5000}
            step={50}
            onChange={(e) => {
              const v = Number(e.target.value)
              if (v >= 300 && v <= 5000) setPresupuesto(v)
            }}
            aria-label="Presupuesto en dólares"
          />
        </div>
        <input
          type="range"
          className="presupuesto-slider"
          min={300}
          max={5000}
          step={50}
          value={valor}
          onChange={(e) => setPresupuesto(Number(e.target.value))}
          aria-label="Slider de presupuesto"
        />
        <div className="presupuesto-range-labels">
          <span>US$ 300</span>
          <span>US$ 5.000</span>
        </div>
        <p className="presupuesto-hint">{textoPresupuesto(valor)}</p>
      </div>

      <div className="quick-picks">
        <h3>Presupuestos populares</h3>
        <div className="quick-picks-grid">
          {QUICK_PICKS.map((pick) => (
            <button
              key={pick.label}
              type="button"
              className={`quick-pick-card ${valor === pick.valor ? 'selected' : ''}`}
              onClick={() => setPresupuesto(pick.valor)}
            >
              <span className="quick-pick-label">{pick.label}</span>
              <span className="quick-pick-valor">{fmtPrecio(pick.valor)}</span>
              <span className="quick-pick-descripcion">{pick.descripcion}</span>
            </button>
          ))}
        </div>
      </div>

      <AyudaContextual>
        <p>
          El presupuesto cubre solo las piezas de la torre. El monitor, el
          teclado, el mouse y el sistema operativo se compran aparte, así que no
          los descontamos de este monto.
        </p>
        <p>
          Si el total recomendado queda un poco por debajo o por encima, te lo
          mostramos en el resumen final junto con los ajustes que hicimos.
        </p>
      </AyudaContextual>
    </div>
  )
}
