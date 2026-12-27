import { AyudaContextual } from '../components/AyudaContextual'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { Selector } from '../components/Selector'
import { SelectorCatalogo } from '../components/SelectorCatalogo'
import { NavegacionHerramientas } from '../components/NavegacionHerramientas'
import { TerminoTecnico } from '../components/TerminoTecnico'
import { useMemo, useRef, useState } from 'react'
import { useComponents } from '../hooks/useComponents'
import {
  AREAS_SIM,
  DOCUMENTACION_SIMULADOR,
  ESCENARIOS_SIM,
  simularBuild,
  type AreaId,
  type EscenarioSimId,
  type PiezasSim,
  type ResultadoSimulacion,
} from '../lib/simulador'
import type { Componente } from '../lib/catalogo'

const USOS: Record<EscenarioSimId, string> = {
  'gaming-1080p': 'Juegos · Full HD (1080p)',
  'gaming-1440p': 'Juegos · QHD (1440p)',
  'gaming-4k': 'Juegos · 4K',
  trabajo: 'Trabajo y estudio',
  edicion: 'Edición de video y contenido',
}

const PIEZAS_PRINCIPALES: AreaId[] = ['cpu', 'gpu', 'ram']
const AREAS_PRINCIPALES = AREAS_SIM.filter(({ id }) => PIEZAS_PRINCIPALES.includes(id))
const AREAS_ADICIONALES = AREAS_SIM.filter(({ id }) => !PIEZAS_PRINCIPALES.includes(id))
const formatoPeso = new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 1 })
const formatoPuntos = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 })
const AYUDA_PIEZAS: Record<AreaId, string> = {
  cpu: 'Hace los cálculos de la computadora. Influye al usar programas, editar archivos y jugar.',
  gpu: 'Dibuja la imagen y acelera tareas gráficas. En juegos a alta resolución suele ser la pieza más importante.',
  ram: 'Guarda lo que estás usando en el momento. Si se llena, abrir varias tareas a la vez puede hacer que la PC se sienta más lenta.',
  storage: 'Guarda tus archivos y programas. Influye en tiempos de arranque y carga.',
  psu: 'Entrega energía a las piezas. El simulador compara su potencia con el consumo estimado usando los datos disponibles.',
  cooler: 'Disipa el calor del procesador. Ayuda a mantener el rendimiento cuando la PC trabaja durante mucho tiempo.',
}

export function SimuladorPage() {
  const { components, types, loading, error, refresh } = useComponents()
  const [escenarioId, setEscenarioId] = useState<EscenarioSimId>('gaming-1080p')
  const [piezas, setPiezas] = useState<Partial<Record<AreaId, string>>>({})
  const [calculo, setCalculo] = useState<{
    resultado: ResultadoSimulacion
    escenarioId: EscenarioSimId
    seleccion: PiezasSim
  } | null>(null)
  const tituloResultado = useRef<HTMLHeadingElement>(null)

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

  const escenario =
    ESCENARIOS_SIM.find((e) => e.id === escenarioId) ?? ESCENARIOS_SIM[0]
  const elegidas = AREAS_SIM.filter(({ id }) => seleccion[id]).length
  const tienePiezas = elegidas > 0
  const resultado = calculo?.escenarioId === escenarioId && calculo.seleccion === seleccion
    ? calculo.resultado : null
  const pendiente = Boolean(calculo && tienePiezas && !resultado)

  function calcular() {
    const resultado = simularBuild(seleccion, escenarioId)
    if (!resultado) return
    setCalculo({ resultado, escenarioId, seleccion })
    tituloResultado.current?.focus({ preventScroll: true })
    tituloResultado.current?.scrollIntoView({ block: 'start' })
  }

  function cambiarPieza(area: AreaId, id: string) {
    const value = id || undefined
    setPiezas((prev) => prev[area] === value ? prev : { ...prev, [area]: value })
  }

  function limpiarPiezas() {
    setPiezas({})
    setCalculo(null)
  }

  if (loading) {
    return (
      <div className="herramienta-page">
        <div className="container herramienta-container" aria-busy="true" aria-label="Cargando simulador">
          <div className="skeleton herramienta-skeleton-titulo" />
          <div className="skeleton herramienta-skeleton-panel" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className="social-vacio social-vacio-error" role="alert">
            <IconoInterfaz nombre="error" />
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

  const areasElegidas = resultado?.areas.filter(({ id }) => seleccion[id]) ?? []
  const areasConDatos = areasElegidas.filter((area): area is typeof area & { score: number } => area.score != null)
  const areasSinPuntaje = areasElegidas.filter(({ score }) => score == null)
  const pesoTotal = areasConDatos.reduce((suma, area) => suma + area.peso, 0)
  const extrasElegidos = AREAS_ADICIONALES.filter(({ id }) => Boolean(piezas[id])).length
  const areaPrioritaria = resultado?.cuello && resultado.siguiente &&
    resultado.cuello.score !== resultado.siguiente.score
    ? resultado.cuello
    : null

  function campoPieza({ id, label }: (typeof AREAS_SIM)[number]) {
    const opciones = porArea.get(id) ?? []
    return (
      <div key={id} className="herramienta-campo">
        <div className="simulador-etiqueta">
          <label htmlFor={`sim-${id}`}>{label}</label>
          <TerminoTecnico termino={label} definicion={AYUDA_PIEZAS[id]} soloIcono />
        </div>
        <SelectorCatalogo
          id={`sim-${id}`}
          value={piezas[id] ?? ''}
          onChange={(value) => cambiarPieza(id, value)}
          disabled={opciones.length === 0}
          opciones={[
            { value: '', label: 'Sin componente' },
            ...opciones.map((comp) => ({ value: comp.id, label: comp.name, detalle: comp.brand, foto: comp.image_url })),
          ]}
        />
      </div>
    )
  }

  return (
    <div className="herramienta-page">
      <div className="container herramienta-container">
        <CabeceraPagina
          titulo="Simula el rendimiento de tu PC"
          descripcion="Compara tus piezas con un puntaje orientativo para jugar, trabajar o editar contenido."
          icono="speed"
        />
        <NavegacionHerramientas />

        <div className="herramienta-layout">
          <section className="herramienta-panel" aria-labelledby="sim-piezas-titulo">
            <div className="herramienta-panel-cab">
              <h2 id="sim-piezas-titulo">Tu configuración</h2>
              {Object.values(piezas).some(Boolean) && (
                <button type="button" className="herramienta-accion" onClick={limpiarPiezas}>
                  Quitar piezas
                </button>
              )}
            </div>

            <label className="herramienta-campo">
              ¿Para qué vas a usar la PC?
              <Selector value={escenarioId} onChange={(e) => setEscenarioId(e.target.value as EscenarioSimId)}>
                {ESCENARIOS_SIM.map(({ id }) => <option value={id} key={id}>{USOS[id]}</option>)}
              </Selector>
            </label>
            <p className="herramienta-nota">{escenario.descripcion}</p>
            <AyudaContextual titulo="¿Qué resolución elijo para jugar?">
              <p>Elige la resolución a la que juegas. Full HD (1080p), QHD (1440p) y 4K indican cuántos píxeles componen la imagen. Si no sabes cuál usa tu monitor, puedes empezar con Full HD.</p>
            </AyudaContextual>

            {AREAS_PRINCIPALES.map(campoPieza)}
            <AyudaContextual titulo={`Almacenamiento, fuente y refrigeración${extrasElegidos > 0 ? ` (${extrasElegidos} elegidas)` : ''}`}>
              <p>Son opcionales. Agrégalas si quieres incluirlas en el puntaje.</p>
              <div className="simulador-campos">
                {AREAS_ADICIONALES.map(campoPieza)}
              </div>
            </AyudaContextual>
            <div className="simulador-calculo">
              <button type="button" className="btn btn-primary" disabled={!tienePiezas} onClick={calcular}>
                <IconoInterfaz nombre="speed" />
                {calculo ? 'Recalcular puntaje' : 'Calcular puntaje'}
              </button>
              <p className="herramienta-nota">
                {tienePiezas ? `${elegidas} de ${AREAS_SIM.length} piezas elegidas` : 'Elige al menos una pieza para calcular.'}
              </p>
            </div>
          </section>

          <section className="herramienta-panel" aria-labelledby="sim-resultado-titulo">
            <h2 id="sim-resultado-titulo" ref={tituloResultado} tabIndex={-1}>Resultado estimado</h2>
            <div className="simulador-estado">
              {!resultado ? (
                <div className="simulador-guia" role="status">
                  <IconoInterfaz nombre="speed" />
                  {pendiente ? (
                    <div>
                      <h3>Tu selección cambió</h3>
                      <p>Pulsa «Recalcular puntaje» para actualizar el resultado.</p>
                    </div>
                  ) : (
                    <div>
                      <h3>Cómo obtener tu puntaje</h3>
                      <ol>
                        <li>Selecciona el uso principal del equipo.</li>
                        <li>Busca al menos una pieza por nombre o marca.</li>
                        <li>Pulsa «Calcular puntaje» para ver qué obtuvo cada pieza y cuánto influyó en el resultado.</li>
                      </ol>
                    </div>
                  )}
                </div>
              ) : areasConDatos.length === 0 ? (
                <p className="herramienta-nota" role="status">No pudimos puntuar las piezas elegidas con los datos del catálogo. Abre el detalle para ver qué falta o prueba con otro modelo.</p>
              ) : (
                <>
                  <div className="simulador-puntaje">
                    <span className="simulador-puntaje-etiqueta">Puntaje · {USOS[resultado.escenario.id]}</span>
                    <strong role="status">{resultado.total}<span> / 100</span></strong>
                    <div className="simulador-medidor" aria-hidden="true">
                      <span style={{ width: `${resultado.total}%` }} />
                    </div>
                    <p><strong>Más alto es mejor.</strong> 100 es el máximo de la escala de BuildSafe. Compara montajes para el mismo uso y con los mismos tipos de piezas evaluados.</p>
                    <p>{areasConDatos.length === 1
                      ? `El resultado es la nota de «${areasConDatos[0].label}», la única pieza que pudimos evaluar.`
                      : 'La nota final combina los puntajes de las piezas que pudimos evaluar.'}</p>
                    <p>Evaluamos {areasConDatos.length} de {elegidas} {elegidas === 1 ? 'pieza elegida' : 'piezas elegidas'}.
                      {areasSinPuntaje.length > 0 && ` Sin puntaje por falta de datos: ${areasSinPuntaje.map(({ label }) => label).join(', ')}.`}
                    </p>
                    <p><strong>Fuente de datos:</strong> fichas que BuildSafe incorpora desde <a href="https://www.solotodo.cl/">SoloTodo</a> y niveles del catálogo de BuildSafe.</p>
                  </div>
                  <div className="simulador-lectura">
                    {areaPrioritaria ? (
                      <>
                        <TerminoTecnico termino="Área a revisar" />
                        <p><strong>{areaPrioritaria.label}</strong></p>
                        <p>Obtuvo {areaPrioritaria.score} de 100, la nota más baja entre las piezas evaluadas.</p>
                      </>
                    ) : areasConDatos.length < 2 ? (
                      <p>Agrega otra pieza con datos para comparar el rendimiento entre áreas.</p>
                    ) : resultado.areas.some(({ score }) => score != null && score !== resultado.cuello?.score) ? (
                      <p>Varias áreas comparten el puntaje más bajo.</p>
                    ) : (
                      <p>Todas las piezas evaluadas obtuvieron la misma nota.</p>
                    )}
                  </div>
                  <p className="herramienta-nota">
                    <strong>Qué significa la influencia.</strong> Indica cuánto cuenta la nota de cada pieza en el resultado. Si una pieza tiene 80 puntos y su influencia es del 50 %, aporta 40 puntos al total.
                  </p>
                  <ul className="simulador-resumen-areas" aria-label="Nota, influencia y aporte de cada pieza">
                    {areasConDatos.map((area) => {
                      const influencia = area.peso / pesoTotal
                      return (
                        <li key={area.id}>
                          <span>{area.label}</span>
                          <strong>{area.score}/100</strong>
                          <small>Influencia en el resultado: {formatoPeso.format(influencia)}</small>
                          <small>Aporta {formatoPuntos.format(area.score * influencia)} puntos al total</small>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </div>

            {resultado && (
              <>
                {areasConDatos.length > 0 && (
                  <p className="herramienta-nota">Para conocer los FPS o el cuello de botella, hace falta probar un juego concreto. La compatibilidad se revisa en el armador.</p>
                )}
                <AyudaContextual titulo="Qué datos se usaron en cada pieza">
                  <ul className="simulador-areas">
                    {areasElegidas.map((area) => (
                      <li key={area.id}>
                        <div>
                          <strong>{area.label}</strong>
                          <span>{area.score == null ? 'Sin puntaje' : `${area.score}/100`}</span>
                        </div>
                        <p>{area.detalle}</p>
                      </li>
                    ))}
                  </ul>
                </AyudaContextual>
                {resultado.avisos.length > 0 && (
                  <AyudaContextual titulo={`Avisos del cálculo (${resultado.avisos.length})`}>
                    <ul className="simulador-lista-tecnica">
                      {resultado.avisos.map((aviso) => <li key={aviso}>{aviso}</li>)}
                    </ul>
                  </AyudaContextual>
                )}
              </>
            )}
          </section>
        </div>

        <AyudaContextual titulo="De dónde salen los datos y cómo se calcula">
          <p><strong>Especificaciones.</strong> De las fichas del catálogo salen datos como los GB y la velocidad de la memoria, el tipo de disco y los watts de la fuente.</p>
          <p><strong>Notas e influencia.</strong> BuildSafe asigna niveles de 1 a 5 a procesadores y tarjetas gráficas en su catálogo. Para las otras piezas usa las reglas de abajo. La influencia depende del uso y se reparte entre las piezas evaluadas. Los aportes se suman y el total se redondea al punto más cercano.</p>
          <p><strong>Pruebas de referencia.</strong> Si la ficha trae PCMark 10 o 3DMark Time Spy, el detalle los muestra como información adicional. La nota del procesador y la tarjeta gráfica se calcula con su nivel del catálogo.</p>
          <ol className="simulador-lista-tecnica">
            {DOCUMENTACION_SIMULADOR.map((linea) => <li key={linea}>{linea}</li>)}
          </ol>
          <h3 className="simulador-pesos-titulo">Influencia con las seis piezas evaluadas · {USOS[escenario.id]}</h3>
          <dl className="simulador-pesos">
            {AREAS_SIM.map(({ id, label }) => (
              <div key={id}><dt>{label}</dt><dd>{Math.round(escenario.pesos[id] * 100)}%</dd></div>
            ))}
          </dl>
        </AyudaContextual>
      </div>
    </div>
  )
}
