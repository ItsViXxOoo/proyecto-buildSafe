import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useComponents } from '../hooks/useComponents'
import { fmtPrecio } from '../lib/formato'
import { NivelBadge } from '../builder-rapido/NivelBadge'
import { TIPO_ICONOS } from '../builder-rapido/ComponenteRecomendado'
import {
  AREAS_SIM,
  DOCUMENTACION_SIMULADOR,
  ESCENARIOS_SIM,
  simularBuild,
  type AreaId,
  type EscenarioSimId,
  type EstadoArea,
  type PiezasSim,
} from '../lib/simulador'
import type { Componente } from '../lib/catalogo'

const ETIQUETA_ESTADO: Record<EstadoArea, string> = {
  ok: 'Correcto',
  atencion: 'Atención',
  limitante: 'Cuello de botella',
  'sin-datos': 'Sin datos',
}

export function SimuladorPage() {
  const { components, types, loading, error, refresh } = useComponents()
  const [escenarioId, setEscenarioId] = useState<EscenarioSimId>('gaming-1080p')
  const [piezas, setPiezas] = useState<Partial<Record<AreaId, string>>>({})

  const tipoPorSlug = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const tipo of types) mapa.set(tipo.slug, tipo.id)
    return mapa
  }, [types])

  const porArea = useMemo(() => {
    const mapa = new Map<AreaId, Componente[]>()
    for (const area of AREAS_SIM) {
      const tipoId = tipoPorSlug.get(area.id)
      mapa.set(
        area.id,
        tipoId ? components.filter((c) => c.type_id === tipoId) : [],
      )
    }
    return mapa
  }, [components, tipoPorSlug])

  const componentesPorId = useMemo(
    () => new Map(components.map((c) => [c.id, c])),
    [components],
  )

  const seleccion = useMemo(() => {
    const salida: PiezasSim = {}
    for (const area of AREAS_SIM) {
      const id = piezas[area.id]
      salida[area.id] = id ? (componentesPorId.get(id) ?? null) : null
    }
    return salida
  }, [componentesPorId, piezas])

  const resultado = useMemo(
    () => simularBuild(seleccion, escenarioId),
    [escenarioId, seleccion],
  )

  const escenario =
    ESCENARIOS_SIM.find((e) => e.id === escenarioId) ?? ESCENARIOS_SIM[0]
  const tienePiezas = AREAS_SIM.some((a) => Boolean(piezas[a.id]))

  function cambiarPieza(area: AreaId, id: string) {
    setPiezas((prev) => ({ ...prev, [area]: id || undefined }))
  }

  function limpiarPiezas() {
    setPiezas({})
  }

  if (loading) {
    return (
      <div className="simulador-page">
        <div className="container simulador-container" aria-busy="true">
          <div className="skeleton simulador-sk-hero" />
          <div className="skeleton simulador-sk-escenarios" />
          <div className="simulador-layout">
            <div className="skeleton simulador-sk-panel" />
            <div className="skeleton simulador-sk-resultado" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className="social-vacio social-vacio-error" role="alert">
            <span className="material-symbols-outlined" aria-hidden="true">
              error
            </span>
            <h1>No pudimos cargar el catálogo</h1>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={() => void refresh()}>
              Reintentar
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="simulador-page">
      <div className="container simulador-container">
        <header className="social-hero">
          <div className="social-hero-copy">
            <span className="social-eyebrow">
              <span className="material-symbols-outlined" aria-hidden="true">
                speed
              </span>
              Simulador
            </span>
            <h1>Rendimiento y cuello de botella por áreas</h1>
            <p>
              Elegí tus piezas y un escenario para ver un índice de capacidad de 0
              a 100 en seis áreas y detectar cuál queda más justa. Es un modelo
              determinista y documentado con datos del catálogo: no mide FPS ni
              ejecuta pruebas reales.
            </p>
            <div className="social-hero-acciones">
              <Link to="/comparador" className="btn btn-primary">
                <span className="material-symbols-outlined" aria-hidden="true">
                  compare_arrows
                </span>
                Comparar componentes
              </Link>
              <Link to="/montajes" className="btn btn-ghost">
                <span className="material-symbols-outlined" aria-hidden="true">
                  desktop_windows
                </span>
                Ver montajes reales
              </Link>
            </div>
          </div>
          <aside className="social-hero-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              info
            </span>
            <div>
              <strong>Sin FPS ni mediciones inventadas</strong>
              <p>
                Cada nota sale de nivel de rendimiento, tipo de RAM, interfaz de
                disco, potencia de la fuente y refrigeración declarados en el
                catálogo. Si falta un dato, el área se muestra como «Sin datos».
              </p>
            </div>
          </aside>
        </header>

        <section className="simulador-seccion" aria-labelledby="sim-escenario-titulo">
          <div className="simulador-seccion-cab">
            <div>
              <h2 id="sim-escenario-titulo">
                <span className="material-symbols-outlined" aria-hidden="true">
                  tune
                </span>
                Escenario de uso
              </h2>
              <p>
                El escenario cambia cuánto pesa cada área en el índice general.
              </p>
            </div>
            <span className="social-pill">{escenario.label}</span>
          </div>

          <div
            className="simulador-escenarios"
            role="radiogroup"
            aria-label="Escenario de uso"
          >
            {ESCENARIOS_SIM.map((esc) => {
              const activo = esc.id === escenarioId
              return (
                <button
                  key={esc.id}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  className={`simulador-escenario${activo ? ' activo' : ''}`}
                  onClick={() => setEscenarioId(esc.id)}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {esc.icono}
                  </span>
                  <span>
                    <strong>{esc.label}</strong>
                    <small>{esc.descripcion}</small>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <div className="simulador-layout">
          <section className="simulador-piezas" aria-labelledby="sim-piezas-titulo">
            <div className="simulador-seccion-cab">
              <div>
                <h2 id="sim-piezas-titulo">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    build
                  </span>
                  Elegí tus piezas
                </h2>
                <p>
                  Podés completar solo algunas áreas: el índice se calcula con las
                  que tengan datos.
                </p>
              </div>
              {tienePiezas && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={limpiarPiezas}>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    clear_all
                  </span>
                  Limpiar
                </button>
              )}
            </div>

            <div className="simulador-selectores">
              {AREAS_SIM.map((area) => {
                const idSelect = `sim-${area.id}`
                const opciones = porArea.get(area.id) ?? []
                const elegidoId = piezas[area.id] ?? ''
                const elegido = elegidoId ? componentesPorId.get(elegidoId) : undefined
                const icono = TIPO_ICONOS[area.id] ?? area.icono
                return (
                  <div key={area.id} className="simulador-selector">
                    <div className="simulador-selector-cab">
                      <label htmlFor={idSelect} className="simulador-selector-label">
                        <span className="material-symbols-outlined" aria-hidden="true">
                          {icono}
                        </span>
                        {area.label}
                      </label>
                      <span className="simulador-selector-desc">{area.descripcion}</span>
                    </div>
                    <div className="simulador-selector-fila">
                      <select
                        id={idSelect}
                        className="simulador-select"
                        value={elegidoId}
                        onChange={(e) => cambiarPieza(area.id, e.target.value)}
                      >
                        <option value="">Sin elegir</option>
                        {opciones.map((comp) => (
                          <option key={comp.id} value={comp.id}>
                            {comp.name}
                            {comp.brand ? ` · ${comp.brand}` : ''}
                          </option>
                        ))}
                      </select>
                      {elegidoId && (
                        <button
                          type="button"
                          className="simulador-quitar"
                          onClick={() => cambiarPieza(area.id, '')}
                          aria-label={`Quitar ${area.label}`}
                          title="Quitar pieza"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            close
                          </span>
                        </button>
                      )}
                    </div>
                    {opciones.length === 0 ? (
                      <p className="simulador-selector-nota">
                        No hay {area.label.toLowerCase()} activos en el catálogo.
                      </p>
                    ) : elegido ? (
                      <div className="simulador-elegido">
                        <div className="simulador-elegido-foto">
                          {elegido.image_url ? (
                            <img
                              src={elegido.image_url}
                              alt=""
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          ) : (
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {icono}
                            </span>
                          )}
                        </div>
                        <div className="simulador-elegido-info">
                          <strong>{elegido.name}</strong>
                          <span>
                            {fmtPrecio(elegido.current_price)}
                            {elegido.brand ? ` · ${elegido.brand}` : ''}
                          </span>
                        </div>
                        <NivelBadge tier={elegido.performance_tier} />
                      </div>
                    ) : (
                      <p className="simulador-selector-nota">
                        {opciones.length}{' '}
                        {opciones.length === 1 ? 'opción disponible' : 'opciones disponibles'}.
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          <aside className="simulador-resultado" aria-labelledby="sim-resultado-titulo">
            <div className="simulador-resultado-cab">
              <span className="social-eyebrow">Resultado</span>
              <h2 id="sim-resultado-titulo">Índice de capacidad</h2>
            </div>

            {!resultado ? (
              <div className="simulador-vacio">
                <span className="material-symbols-outlined" aria-hidden="true">
                  query_stats
                </span>
                <h3>Elegí al menos una pieza</h3>
                <p>
                  Seleccioná un procesador, tarjeta gráfica, memoria, disco, fuente
                  o refrigeración para calcular el índice de 0 a 100 y ver qué área
                  queda más justa.
                </p>
                <p className="simulador-vacio-nota">
                  El resultado no es una medición de FPS: es un modelo determinista
                  sobre datos declarados en el catálogo.
                </p>
              </div>
            ) : (
              <>
                <div className="simulador-total">
                  <div
                    className="simulador-donut"
                    style={{
                      background: `conic-gradient(var(--color-primary) ${resultado.total * 3.6}deg, #e2e8f0 0deg)`,
                    }}
                    role="img"
                    aria-label={`Índice general ${resultado.total} de 100`}
                  >
                    <div className="simulador-donut-centro">
                      <strong>{resultado.total}</strong>
                      <span>/ 100</span>
                    </div>
                  </div>
                  <div className="simulador-total-info">
                    <span className="simulador-total-etiqueta">
                      {escenario.label}
                    </span>
                    <p className={`simulador-equilibrio tono-${resultado.equilibrio.tono}`}>
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {resultado.equilibrio.tono === 'ok'
                          ? 'check_circle'
                          : resultado.equilibrio.tono === 'atencion'
                            ? 'warning'
                            : 'error'}
                      </span>
                      {resultado.equilibrio.etiqueta}
                    </p>
                    <p className="simulador-total-detalle">
                      {resultado.equilibrio.detalle}
                    </p>
                  </div>
                </div>

                {resultado.cuello && (
                  <div className="simulador-cuello">
                    <span className="simulador-cuello-etiqueta">
                      <span className="material-symbols-outlined" aria-hidden="true">
                        report
                      </span>
                      Cuello de botella probable
                    </span>
                    <div className="simulador-cuello-cab">
                      <strong>{resultado.cuello.label}</strong>
                      <span>{resultado.cuello.score}/100</span>
                    </div>
                    <div className="simulador-barra" aria-hidden="true">
                      <span
                        className="simulador-barra-relleno limitante"
                        style={{ width: `${resultado.cuello.score ?? 0}%` }}
                      />
                    </div>
                    <p className="simulador-cuello-texto">{resultado.recomendacion}</p>
                    {resultado.siguiente && (
                      <p className="simulador-cuello-siguiente">
                        Segunda área más débil:{' '}
                        <strong>{resultado.siguiente.label}</strong> (
                        {resultado.siguiente.score}/100)
                      </p>
                    )}
                  </div>
                )}

                {resultado.avisos.length > 0 && (
                  <div className="simulador-avisos" role="status">
                    <strong>
                      <span className="material-symbols-outlined" aria-hidden="true">
                        notifications_active
                      </span>
                      Avisos del modelo
                    </strong>
                    <ul>
                      {resultado.avisos.map((aviso, i) => (
                        <li key={i}>{aviso}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="simulador-aviso-fps">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    info
                  </span>
                  Este índice no representa FPS ni tiempos de prueba reales.
                </p>

                <button type="button" className="btn btn-ghost btn-sm simulador-limpiar" onClick={limpiarPiezas}>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    clear_all
                  </span>
                  Limpiar piezas
                </button>
              </>
            )}
          </aside>
        </div>

        {resultado && (
          <section className="simulador-seccion" aria-labelledby="sim-areas-titulo">
            <div className="simulador-seccion-cab">
              <div>
                <h2 id="sim-areas-titulo">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    bar_chart
                  </span>
                  Detalle por área
                </h2>
                <p>
                  Índice de 0 a 100 y peso de cada área dentro de «{escenario.label}».
                  Las áreas sin datos se excluyen del promedio ponderado.
                </p>
              </div>
            </div>

            <div className="simulador-areas">
              {resultado.areas.map((area) => {
                const icono = TIPO_ICONOS[area.id] ?? area.icono
                const peso = Math.round(area.peso * 100)
                return (
                  <article
                    key={area.id}
                    className={`simulador-area estado-${area.estado}`}
                  >
                    <div className="simulador-area-cab">
                      <div className="simulador-area-titulo">
                        <span className="simulador-area-icono" aria-hidden="true">
                          <span className="material-symbols-outlined">{icono}</span>
                        </span>
                        <div>
                          <h3>{area.label}</h3>
                          <span>{peso}% del peso del escenario</span>
                        </div>
                      </div>
                      <div className="simulador-area-puntaje">
                        <span className={`simulador-chip chip-${area.estado}`}>
                          {ETIQUETA_ESTADO[area.estado]}
                        </span>
                        <strong>{area.score != null ? `${area.score}/100` : 'Sin datos'}</strong>
                      </div>
                    </div>
                    <div className="simulador-barra" aria-hidden="true">
                      <span
                        className={`simulador-barra-relleno estado-${area.estado}`}
                        style={{ width: `${area.score ?? 0}%` }}
                      />
                    </div>
                    <p className="simulador-area-detalle">{area.detalle}</p>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        <section className="simulador-seccion simulador-doc" aria-labelledby="sim-doc-titulo">
          <div className="simulador-seccion-cab">
            <div>
              <h2 id="sim-doc-titulo">
                <span className="material-symbols-outlined" aria-hidden="true">
                  functions
                </span>
                Cómo se calcula el simulador
              </h2>
              <p>
                Fórmula y criterios completos del modelo determinista, sin cajas
                negras.
              </p>
            </div>
          </div>

          <div className="simulador-doc-grid">
            <ol className="simulador-doc-lista">
              {DOCUMENTACION_SIMULADOR.map((linea, i) => (
                <li key={i}>{linea}</li>
              ))}
            </ol>

            <div className="simulador-pesos">
              <h3>Pesos de «{escenario.label}»</h3>
              <table className="simulador-pesos-tabla">
                <caption className="comparador-tabla-caption">
                  Peso de cada área en el escenario {escenario.label}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Área</th>
                    <th scope="col">Peso</th>
                  </tr>
                </thead>
                <tbody>
                  {AREAS_SIM.map((area) => (
                    <tr key={area.id}>
                      <th scope="row">{area.label}</th>
                      <td>{Math.round((escenario.pesos[area.id] ?? 0) * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="simulador-doc-nota">
                Si falta un área, su peso se reparte proporcionalmente entre las
                áreas con datos disponibles. El resultado se redondea al entero
                más cercano.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
