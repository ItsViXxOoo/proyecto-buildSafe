import { AyudaContextual } from '../components/AyudaContextual'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { FotoCatalogo } from '../components/FotoCatalogo'
import { Selector } from '../components/Selector'
import { NavegacionHerramientas } from '../components/NavegacionHerramientas'
import { TerminoTecnico } from '../components/TerminoTecnico'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useComponents } from '../hooks/useComponents'
import { normalizarBusqueda, type Componente, type TipoComponente } from '../lib/catalogo'
import { fmtPrecio } from '../lib/formato'
import { clavesPorTipo, fichaTecnica } from '../lib/componente-specs'
import { nivelDe } from '../builder-rapido/contenido'
import { fotoUrl } from '../builder-avanzado/fotos'

const MAX_COMPARAR = 4
const TAMANO_LISTA = 5

const DATO_CLAVE: Record<string, { ficha: string; label: string }> = {
  cpu: { ficha: 'Núcleos', label: 'Núcleos' },
  gpu: { ficha: 'VRAM', label: 'Memoria de video' },
  motherboard: { ficha: 'Tipo de RAM', label: 'Tipo de RAM' },
  ram: { ficha: 'Capacidad', label: 'Capacidad' },
  storage: { ficha: 'Capacidad', label: 'Capacidad' },
  psu: { ficha: 'Potencia', label: 'Potencia' },
  cooler: { ficha: 'Tipo', label: 'Tipo' },
  case: { ficha: 'Formato máx. de placa', label: 'Formato de placa' },
}

interface BenchmarkDef {
  key: string
  label: string
}

const BENCHMARKS_POR_TIPO: Record<string, BenchmarkDef[]> = {
  cpu: [
    { key: 'pcmark_10_score', label: 'PCMark 10' },
    { key: 'passmark_score', label: 'PassMark' },
    { key: 'cinebench_r20_single_score', label: 'Cinebench R20 (1 núcleo)' },
    { key: 'cinebench_r20_multi_score', label: 'Cinebench R20 (multinúcleo)' },
  ],
  gpu: [
    { key: 'gpu_tdmark_time_spy_score', label: '3DMark Time Spy' },
    { key: 'gpu_tdmark_port_royal_score', label: '3DMark Port Royal' },
  ],
}

function specsDe(comp: Componente): Record<string, unknown> {
  const sp = comp.specs
  return sp && typeof sp === 'object' && !Array.isArray(sp)
    ? (sp as Record<string, unknown>)
    : {}
}

function fmtBenchmark(valor: unknown): string | null {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return valor.toLocaleString('es-CL', { maximumFractionDigits: 2 })
  }
  if (typeof valor === 'string') {
    const texto = valor.trim()
    if (!texto) return null
    const n = Number(texto)
    if (Number.isFinite(n)) {
      return n.toLocaleString('es-CL', { maximumFractionDigits: 2 })
    }
    return texto
  }
  return null
}

function ordenarTipos(tipos: TipoComponente[]): TipoComponente[] {
  const prioridad = ['cpu', 'gpu', 'motherboard', 'ram', 'storage', 'psu', 'cooler', 'case']
  return [...tipos].sort((a, b) => {
    const ia = prioridad.indexOf(a.slug)
    const ib = prioridad.indexOf(b.slug)
    if (ia === -1 && ib === -1) return a.name.localeCompare(b.name, 'es-CL')
    if (ia === -1) return 1
    if (ib === -1) return -1
    return ia - ib
  })
}

export function ComparadorPage() {
  const { components, types, loading, error, refresh } = useComponents()
  const [searchParams, setSearchParams] = useSearchParams()
  const tiposOrdenados = useMemo(() => ordenarTipos(types), [types])
  const tipoParam = searchParams.get('tipo')
  const tipoActivo =
    tiposOrdenados.find((t) => t.slug === tipoParam) ??
    tiposOrdenados.find((t) => t.slug === 'cpu') ??
    tiposOrdenados[0] ??
    null

  const [catalogoAbierto, setCatalogoAbierto] = useState(false)
  const [limiteLista, setLimiteLista] = useState(TAMANO_LISTA)
  const [busquedaEstado, setBusquedaEstado] = useState<{
    tipoId: string
    texto: string
  }>({ tipoId: tipoActivo?.id ?? '', texto: '' })
  const busqueda =
    busquedaEstado.tipoId === (tipoActivo?.id ?? '') ? busquedaEstado.texto : ''
  function setBusqueda(texto: string) {
    setBusquedaEstado({ tipoId: tipoActivo?.id ?? '', texto })
    setLimiteLista(TAMANO_LISTA)
  }

  const componentesPorTipo = useMemo(() => {
    const mapa = new Map<string, Componente[]>()
    for (const comp of components) {
      const lista = mapa.get(comp.type_id)
      if (lista) lista.push(comp)
      else mapa.set(comp.type_id, [comp])
    }
    return mapa
  }, [components])

  const disponibles = useMemo(
    () => (tipoActivo ? (componentesPorTipo.get(tipoActivo.id) ?? []) : []),
    [componentesPorTipo, tipoActivo],
  )
  const disponiblePorId = useMemo(
    () => new Map(disponibles.map((c) => [c.id, c])),
    [disponibles],
  )

  const idsParam = searchParams.get('ids') ?? ''
  const seleccionados = useMemo(() => {
    const ids = idsParam.split(',').filter(Boolean)
    const vistos = new Set<string>()
    const salida: Componente[] = []
    for (const id of ids) {
      if (vistos.has(id)) continue
      vistos.add(id)
      const comp = disponiblePorId.get(id)
      if (comp) salida.push(comp)
      if (salida.length >= MAX_COMPARAR) break
    }
    return salida
  }, [disponiblePorId, idsParam])

  function elegirTipo(slug: string) {
    if (slug === tipoActivo?.slug) return
    setBusquedaEstado({ tipoId: '', texto: '' })
    setCatalogoAbierto(false)
    setLimiteLista(TAMANO_LISTA)
    setSearchParams({ tipo: slug })
  }

  function actualizarSeleccion(siguientes: Componente[]) {
    const params = new URLSearchParams()
    if (tipoActivo) params.set('tipo', tipoActivo.slug)
    if (siguientes.length > 0) params.set('ids', siguientes.map((c) => c.id).join(','))
    setSearchParams(params, { replace: true })
  }

  function agregar(comp: Componente) {
    if (seleccionados.some((c) => c.id === comp.id)) return
    if (seleccionados.length >= MAX_COMPARAR) return
    actualizarSeleccion([...seleccionados, comp])
  }

  function quitar(id: string) {
    actualizarSeleccion(seleccionados.filter((c) => c.id !== id))
  }

  function limpiar() {
    actualizarSeleccion([])
  }

  const filtrados = useMemo(() => {
    const tokens = normalizarBusqueda(busqueda).split(/\s+/).filter(Boolean)
    if (!tokens.length) return disponibles
    return disponibles.filter((c) => {
      const texto = normalizarBusqueda(`${c.name} ${c.brand ?? ''}`)
      return tokens.every((token) => texto.includes(token))
    })
  }, [busqueda, disponibles])

  const visiblesLista = filtrados.slice(0, limiteLista)

  const filasSpecs = useMemo(() => {
    if (seleccionados.length === 0) return []
    const porComponente = seleccionados.map((comp) => {
      const base = {
        ...comp,
        tipoSlug: tipoActivo?.slug ?? '',
        specs: specsDe(comp),
      }
      const pares = new Map<string, string>()
      for (const par of [...clavesPorTipo(base), ...fichaTecnica(base)]) {
        if (!pares.has(par.etiqueta)) pares.set(par.etiqueta, par.valor)
      }
      return pares
    })
    const etiquetas: string[] = []
    const vistas = new Set<string>()
    for (const mapa of porComponente) {
      for (const etiqueta of mapa.keys()) {
        if (!vistas.has(etiqueta)) {
          vistas.add(etiqueta)
          etiquetas.push(etiqueta)
        }
      }
    }
    return etiquetas.map((etiqueta) => ({
      etiqueta,
      valores: porComponente.map((mapa) => mapa.get(etiqueta) ?? null),
    }))
  }, [seleccionados, tipoActivo?.slug])

  const filasBenchmarks = useMemo(() => {
    if (seleccionados.length === 0 || !tipoActivo) return []
    const defs = BENCHMARKS_POR_TIPO[tipoActivo.slug] ?? []
    const filas: { etiqueta: string; valores: (string | null)[] }[] = []
    for (const def of defs) {
      const valores = seleccionados.map((c) => fmtBenchmark(specsDe(c)[def.key]))
      if (valores.some((v) => v != null)) {
        filas.push({ etiqueta: def.label, valores })
      }
    }
    return filas
  }, [seleccionados, tipoActivo])

  if (loading) {
    return (
      <div className="herramienta-page">
        <div className="container herramienta-container" aria-busy="true" aria-label="Cargando comparador">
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

  if (tiposOrdenados.length === 0) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className="social-vacio">
            <IconoInterfaz nombre="compare_arrows" />
            <h1>No hay componentes para comparar</h1>
            <p>El catálogo no tiene tipos de componente activos en este momento.</p>
            <Link to="/builder" className="btn btn-primary">
              Ir al PC Builder
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const tipoNombre = tipoActivo?.name ?? 'Componentes'
  const mostrarLista = busqueda.trim().length > 0 || catalogoAbierto
  const lleno = seleccionados.length === MAX_COMPARAR
  const hayDetalles = filasSpecs.length > 0 || filasBenchmarks.length > 0
  const datoClave = DATO_CLAVE[tipoActivo?.slug ?? '']
  const filaClave = filasSpecs.find(({ etiqueta }) => etiqueta === datoClave?.ficha)

  return (
    <div className="herramienta-page">
      <div className="container herramienta-container">
        <CabeceraPagina
          titulo="Compara componentes"
          descripcion="Elige un tipo de pieza y agrega hasta cuatro modelos."
          icono="compare_arrows"
        />
        <NavegacionHerramientas />

        <div className="herramienta-layout">
          <section className="herramienta-panel" aria-labelledby="buscar-componentes">
            <h2 id="buscar-componentes">Elige tus piezas</h2>
            <label className="herramienta-campo">
              Tipo de componente
              <Selector value={tipoActivo?.slug ?? ''} onChange={(e) => elegirTipo(e.target.value)}>
                {tiposOrdenados.map(({ slug, name }) => (
                  <option key={slug} value={slug}>{name}</option>
                ))}
              </Selector>
            </label>
            <label className="herramienta-campo">
              Buscar por nombre o marca
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Escribe un nombre o marca"
              />
            </label>

            {seleccionados.length > 0 && (
              <a href="#comparador-resultado-titulo" className="herramienta-accion herramienta-salto">
                Ver comparación
              </a>
            )}
            {disponibles.length === 0 ? (
              <p className="herramienta-nota">No hay piezas disponibles en esta categoría.</p>
            ) : (
              <>
                {!busqueda.trim() && (
                  <button
                    type="button"
                    className="herramienta-accion"
                    aria-expanded={catalogoAbierto}
                    aria-controls="comparador-modelos"
                    onClick={() => setCatalogoAbierto((abierto) => !abierto)}
                  >
                    {catalogoAbierto ? 'Ocultar catálogo' : 'Explorar catálogo'}
                    <IconoInterfaz nombre="expand_more" className={catalogoAbierto ? 'herramienta-chevron-abierto' : undefined} />
                  </button>
                )}
                <div id="comparador-modelos" hidden={!mostrarLista}>
                  {filtrados.length === 0 ? (
                    <p className="herramienta-nota">No encontramos modelos con esa búsqueda.</p>
                  ) : (
                    <>
                      <ul className="comparador-lista">
                        {visiblesLista.map((comp) => {
                          const elegido = seleccionados.some((c) => c.id === comp.id)
                          return (
                            <li key={comp.id} className="comparador-opcion">
                              <FotoCatalogo url={comp.image_url} />
                              <div>
                                <strong>{comp.name}</strong>
                                {comp.brand && <span>{comp.brand}</span>}
                                <span>{comp.current_price == null ? 'Sin precio informado' : fmtPrecio(comp.current_price)}</span>
                              </div>
                              <button
                                type="button"
                                className="comparador-opcion-btn"
                                onClick={() => (elegido ? quitar(comp.id) : agregar(comp))}
                                disabled={!elegido && lleno}
                                aria-label={elegido ? `Quitar ${comp.name}` : `Agregar ${comp.name}`}
                              >
                                {elegido ? 'Quitar' : 'Agregar'}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                      {filtrados.length > visiblesLista.length && (
                        <button
                          type="button"
                          className="herramienta-accion"
                          onClick={() => setLimiteLista((limite) => limite + TAMANO_LISTA)}
                        >
                          Mostrar más modelos
                        </button>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </section>

          <section className="herramienta-panel" aria-labelledby="comparador-resultado-titulo">
            <div className="herramienta-panel-cab">
              <h2 id="comparador-resultado-titulo" tabIndex={-1}>Tu comparación</h2>
              {seleccionados.length > 0 && (
                <button type="button" className="herramienta-accion" onClick={limpiar}>
                  Quitar todas
                </button>
              )}
            </div>
            <p className="herramienta-nota" role="status">
              {seleccionados.length === 0
                ? 'Agrega una pieza para ver sus datos.'
                : lleno ? 'Agregaste el máximo de cuatro piezas.' : `${seleccionados.length} de ${MAX_COMPARAR} piezas seleccionadas.`}
            </p>

            {seleccionados.length > 0 && (
              <>
                <div className="comparador-resumen">
                  {seleccionados.map((comp, i) => {
                    const nivel = nivelDe(comp.performance_tier)
                    const valorClave = filaClave?.valores[i]
                    const volver = `/comparador?${searchParams.toString()}`
                    return (
                      <article className="comparador-pieza" key={comp.id}>
                        <div className="comparador-pieza-cab">
                          <div className="comparador-pieza-foto" aria-hidden="true">
                            <IconoInterfaz nombre="memory" />
                            {comp.image_url && (
                              <img
                                src={fotoUrl(comp.image_url, 96) ?? comp.image_url}
                                alt=""
                                loading="lazy"
                                onError={(e) => { e.currentTarget.hidden = true }}
                              />
                            )}
                          </div>
                          <button
                            type="button"
                            className="comparador-quitar"
                            onClick={() => quitar(comp.id)}
                            aria-label={`Quitar ${comp.name} de la comparación`}
                          >
                            <IconoInterfaz nombre="close" />
                          </button>
                        </div>
                        <h3>
                          <Link to={`/componente/${comp.id}?${new URLSearchParams({ volver })}`}>{comp.name}</Link>
                        </h3>
                        <strong className="comparador-precio">
                          {comp.current_price == null ? 'Sin precio informado' : fmtPrecio(comp.current_price)}
                        </strong>
                        {(nivel || valorClave) && (
                          <dl>
                            {nivel && <div><dt><TerminoTecnico termino="Rendimiento" /></dt><dd>{nivel.label}</dd></div>}
                            {valorClave && <div><dt><TerminoTecnico termino={datoClave.label} /></dt><dd>{valorClave}</dd></div>}
                          </dl>
                        )}
                      </article>
                    )
                  })}
                </div>
                {hayDetalles && (
                  <AyudaContextual titulo="Ver ficha técnica y pruebas">
                    <p>Selecciona el nombre de un atributo para ver qué significa. Compara puntajes de la misma prueba y versión.</p>
                    <div className="comparador-ficha">
                      <p className="comparador-tabla-ayuda" data-modelos={seleccionados.length}>
                        Desplaza la tabla hacia los lados para ver las demás columnas.
                      </p>
                      <div className="comparador-tabla-wrap" role="region" aria-label="Tabla de detalles técnicos" tabIndex={0}>
                        <table className="comparador-tabla">
                          <caption className="herramienta-solo-lector">Detalles de {tipoNombre.toLowerCase()}</caption>
                          <thead>
                            <tr>
                              <th scope="col">Atributo</th>
                              {seleccionados.map(({ id, name }) => <th key={id} scope="col">{name}</th>)}
                            </tr>
                          </thead>
                          {[
                            { titulo: 'Especificaciones', filas: filasSpecs },
                            { titulo: 'Pruebas de rendimiento', filas: filasBenchmarks },
                          ].filter(({ filas }) => filas.length > 0).map(({ titulo, filas }) => (
                            <tbody key={titulo}>
                              <tr className="comparador-grupo"><th colSpan={seleccionados.length + 1} scope="colgroup">{titulo}</th></tr>
                              {filas.map(({ etiqueta, valores }) => (
                                <tr key={etiqueta}>
                                  <th scope="row"><TerminoTecnico termino={etiqueta} /></th>
                                  {valores.map((valor, i) => <td key={seleccionados[i].id}>{valor ?? 'Sin dato'}</td>)}
                                </tr>
                              ))}
                            </tbody>
                          ))}
                        </table>
                      </div>
                    </div>
                  </AyudaContextual>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
