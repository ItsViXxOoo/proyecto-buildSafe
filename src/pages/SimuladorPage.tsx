import { AyudaContextual } from '../components/AyudaContextual'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { Selector } from '../components/Selector'
import { SelectorCatalogo } from '../components/SelectorCatalogo'
import { NavegacionHerramientas } from '../components/NavegacionHerramientas'
import { useMemo, useState } from 'react'
import { useComponents } from '../hooks/useComponents'
import {
  AREAS_SIM,
  DOCUMENTACION_SIMULADOR,
  ESCENARIOS_SIM,
  simularBuild,
  type AreaId,
  type EscenarioSimId,
  type PiezasSim,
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

  const areasConDatos = resultado?.areas.filter(({ score }) => score != null).length ?? 0
  const extrasElegidos = AREAS_ADICIONALES.filter(({ id }) => Boolean(piezas[id])).length
  const areaPrioritaria = resultado?.cuello && resultado.siguiente &&
    resultado.cuello.score !== resultado.siguiente.score
    ? resultado.cuello
    : null

  function campoPieza({ id, label }: (typeof AREAS_SIM)[number]) {
    const opciones = porArea.get(id) ?? []
    return (
      <div key={id} className="herramienta-campo">
        <label htmlFor={`sim-${id}`}>{label}</label>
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
          titulo="Simulá el rendimiento de tu PC"
          descripcion="Elegí un uso y las piezas que querés evaluar."
          icono="speed"
        />
        <NavegacionHerramientas />

        <div className="herramienta-layout">
          <section className="herramienta-panel" aria-labelledby="sim-piezas-titulo">
            <div className="herramienta-panel-cab">
              <h2 id="sim-piezas-titulo">Tu configuración</h2>
              {tienePiezas && (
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

            {AREAS_PRINCIPALES.map(campoPieza)}
            <AyudaContextual titulo={`Más piezas${extrasElegidos > 0 ? ` (${extrasElegidos} elegidas)` : ''}`}>
              <div className="simulador-campos">
                {AREAS_ADICIONALES.map(campoPieza)}
              </div>
            </AyudaContextual>
            {tienePiezas && (
              <a href="#sim-resultado-titulo" className="herramienta-accion herramienta-salto">
                Ver resultado
              </a>
            )}
          </section>

          <section className="herramienta-panel" aria-labelledby="sim-resultado-titulo">
            <h2 id="sim-resultado-titulo" tabIndex={-1}>Resultado estimado</h2>
            <div className="simulador-estado" aria-live="polite" aria-atomic="true">
              {!resultado ? (
                <p className="herramienta-nota">Agregá una pieza para ver su aporte al rendimiento.</p>
              ) : areasConDatos === 0 ? (
                <p className="herramienta-nota">El catálogo no tiene datos suficientes de las piezas elegidas para calcular un puntaje.</p>
              ) : (
                <>
                  <div className="simulador-puntaje">
                    <strong>{resultado.total}<span> / 100</span></strong>
                    <div className="simulador-medidor" aria-hidden="true">
                      <span style={{ width: `${resultado.total}%` }} />
                    </div>
                    <p>Basado en {areasConDatos} de {AREAS_SIM.length} áreas.</p>
                  </div>
                  <div className="simulador-lectura">
                    {areaPrioritaria ? (
                      <p>Área con menor puntaje <strong>{areaPrioritaria.label}</strong></p>
                    ) : areasConDatos < 2 ? (
                      <p>Agregá otra pieza con datos para comparar el rendimiento entre áreas.</p>
                    ) : (
                      <p>Varias áreas comparten el puntaje más bajo.</p>
                    )}
                  </div>
                </>
              )}
            </div>

            {resultado && (
              <>
                <p className="herramienta-nota">El puntaje sirve como orientación y se calcula con los datos del catálogo.</p>
                <AyudaContextual titulo="Ver detalle por área">
                  <ul className="simulador-areas">
                    {resultado.areas.map((area) => (
                      <li key={area.id}>
                        <div>
                          <strong>{area.label}</strong>
                          <span>{area.score == null ? 'Sin datos' : `${area.score}/100`}</span>
                        </div>
                        <p>{area.detalle}</p>
                      </li>
                    ))}
                  </ul>
                  {areaPrioritaria && <p className="simulador-recomendacion">{resultado.recomendacion}</p>}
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

        <AyudaContextual titulo="Cómo se calcula el puntaje">
          <p>El índice combina las piezas con datos disponibles y le da más peso a las más importantes para el uso elegido. Los cuadros por segundo (FPS) se miden ejecutando un juego.</p>
          <ol className="simulador-lista-tecnica">
            {DOCUMENTACION_SIMULADOR.map((linea) => <li key={linea}>{linea}</li>)}
          </ol>
          <h3 className="simulador-pesos-titulo">Pesos para {USOS[escenario.id]}</h3>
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
