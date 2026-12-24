import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useComponents } from '../hooks/useComponents'
import type { Componente, TipoComponente } from '../lib/catalogo'
import { fmtPrecio } from '../lib/formato'
import { clavesPorTipo, fichaTecnica } from '../lib/componente-specs'
import { NivelBadge } from '../builder-rapido/NivelBadge'
import { TIPO_ICONOS } from '../builder-rapido/ComponenteRecomendado'
import { fotoUrl } from '../builder-avanzado/fotos'

const MAX_COMPARAR = 4
const LIMITE_LISTA = 60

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

  const [busquedaEstado, setBusquedaEstado] = useState<{
    tipoId: string
    texto: string
  }>({ tipoId: tipoActivo?.id ?? '', texto: '' })
  const busqueda =
    busquedaEstado.tipoId === (tipoActivo?.id ?? '') ? busquedaEstado.texto : ''
  function setBusqueda(texto: string) {
    setBusquedaEstado({ tipoId: tipoActivo?.id ?? '', texto })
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
    const q = busqueda.trim().toLowerCase()
    if (!q) return disponibles
    return disponibles.filter((c) => {
      const texto = `${c.name} ${c.brand ?? ''}`.toLowerCase()
      return texto.includes(q)
    })
  }, [busqueda, disponibles])

  const visiblesLista = filtrados.slice(0, LIMITE_LISTA)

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
      <div className="comparador-page">
        <div className="container comparador-container" aria-busy="true">
          <div className="social-hero comparador-hero-skeleton">
            <div className="skeleton comparador-sk-titulo" />
            <div className="skeleton comparador-sk-linea" />
          </div>
          <div className="comparador-layout">
            <div className="skeleton comparador-sk-panel" />
            <div className="skeleton comparador-sk-tabla" />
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

  if (tiposOrdenados.length === 0) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              compare_arrows
            </span>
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
  const iconoTipo = TIPO_ICONOS[tipoActivo?.slug ?? ''] ?? 'memory'

  return (
    <div className="comparador-page">
      <div className="container comparador-container">
        <header className="social-hero">
          <div className="social-hero-copy">
            <span className="social-eyebrow">
              <span className="material-symbols-outlined" aria-hidden="true">
                compare_arrows
              </span>
              Comparador
            </span>
            <h1>Compará componentes del catálogo</h1>
            <p>
              Poné frente a frente hasta 4 piezas del mismo tipo. Vas a ver precio,
              nivel de rendimiento, especificaciones declaradas y los benchmarks
              que realmente están cargados en el catálogo, sin estimaciones ni
              conversiones a FPS.
            </p>
            <div className="social-hero-acciones">
              <Link to="/simulador" className="btn btn-primary">
                <span className="material-symbols-outlined" aria-hidden="true">
                  speed
                </span>
                Simular rendimiento
              </Link>
              <Link to="/builder-avanzado" className="btn btn-ghost">
                <span className="material-symbols-outlined" aria-hidden="true">
                  build
                </span>
                Armar mi PC
              </Link>
            </div>
          </div>
          <aside className="social-hero-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              verified
            </span>
            <div>
              <strong>Datos reales, sin relleno</strong>
              <p>
                Si una pieza no tiene un benchmark o una especificación, la celda
                muestra «Sin dato». No inventamos valores ni convertimos puntajes
                en FPS.
              </p>
            </div>
          </aside>
        </header>

        <div className="comparador-tipos" role="group" aria-label="Tipo de componente a comparar">
          {tiposOrdenados.map((tipo) => {
            const activo = tipo.id === tipoActivo?.id
            const total = (componentesPorTipo.get(tipo.id) ?? []).length
            return (
              <button
                key={tipo.id}
                type="button"
                className={`comparador-tipo${activo ? ' activo' : ''}`}
                aria-pressed={activo}
                onClick={() => elegirTipo(tipo.slug)}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {TIPO_ICONOS[tipo.slug] ?? 'memory'}
                </span>
                <span>{tipo.name}</span>
                <span className="comparador-tipo-count">{total}</span>
              </button>
            )
          })}
        </div>

        <div className="comparador-layout">
          <aside className="comparador-panel" aria-label={`Elegir ${tipoNombre.toLowerCase()} para comparar`}>
            <div className="comparador-panel-cab">
              <div>
                <h2>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {iconoTipo}
                  </span>
                  Elegir {tipoNombre.toLowerCase()}
                </h2>
                <p>
                  {seleccionados.length}/{MAX_COMPARAR} seleccionados. Podés quitar
                  cualquiera de la tabla.
                </p>
              </div>
            </div>

            <label className="comparador-buscar">
              <span className="material-symbols-outlined" aria-hidden="true">
                search
              </span>
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre o marca..."
                aria-label={`Buscar ${tipoNombre.toLowerCase()}`}
              />
            </label>

            {disponibles.length === 0 ? (
              <p className="comparador-panel-vacio">
                No hay {tipoNombre.toLowerCase()} activos en el catálogo.
              </p>
            ) : filtrados.length === 0 ? (
              <p className="comparador-panel-vacio">
                Ningún resultado coincide con «{busqueda.trim()}».
              </p>
            ) : (
              <>
                <ul className="comparador-lista">
                  {visiblesLista.map((comp) => {
                    const elegido = seleccionados.some((c) => c.id === comp.id)
                    const lleno = seleccionados.length >= MAX_COMPARAR
                    return (
                      <li
                        key={comp.id}
                        className={`comparador-opcion${elegido ? ' elegido' : ''}`}
                      >
                        <div className="comparador-opcion-foto">
                          {comp.image_url ? (
                            <img
                              src={fotoUrl(comp.image_url, 64) ?? comp.image_url}
                              alt=""
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          ) : (
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {iconoTipo}
                            </span>
                          )}
                        </div>
                        <div className="comparador-opcion-info">
                          <strong>{comp.name}</strong>
                          <span>
                            {comp.brand ?? 'Sin marca'} · {fmtPrecio(comp.current_price)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={`comparador-opcion-btn${elegido ? ' quitar' : ''}`}
                          onClick={() => (elegido ? quitar(comp.id) : agregar(comp))}
                          disabled={!elegido && lleno}
                          aria-label={
                            elegido
                              ? `Quitar ${comp.name} de la comparación`
                              : `Agregar ${comp.name} a la comparación`
                          }
                          title={
                            !elegido && lleno
                              ? `Máximo ${MAX_COMPARAR} componentes`
                              : undefined
                          }
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            {elegido ? 'remove' : 'add'}
                          </span>
                          {elegido ? 'Quitar' : 'Agregar'}
                        </button>
                      </li>
                    )
                  })}
                </ul>
                {filtrados.length > visiblesLista.length && (
                  <p className="comparador-panel-nota">
                    Mostrando {visiblesLista.length} de {filtrados.length}. Afiná la
                    búsqueda para ver el resto.
                  </p>
                )}
              </>
            )}
          </aside>

          <section className="comparador-resultado" aria-labelledby="comparador-resultado-titulo">
            <div className="comparador-resultado-cab">
              <div>
                <h2 id="comparador-resultado-titulo">Comparación de {tipoNombre.toLowerCase()}</h2>
                <p>
                  {seleccionados.length === 0
                    ? 'Elegí entre 1 y 4 piezas para empezar.'
                    : `${seleccionados.length} de ${MAX_COMPARAR} piezas seleccionadas.`}
                </p>
              </div>
              {seleccionados.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={limpiar}>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    clear_all
                  </span>
                  Limpiar selección
                </button>
              )}
            </div>

            {seleccionados.length === 0 ? (
              <div className="comparador-vacio">
                <span className="material-symbols-outlined" aria-hidden="true">
                  compare
                </span>
                <h3>Sin componentes seleccionados</h3>
                <p>
                  Buscá piezas en el panel de la izquierda y agregalas para ver la
                  tabla comparativa. Las especificaciones y benchmarks se leen
                  directo del catálogo.
                </p>
                <ul className="comparador-vacio-lista">
                  <li>Hasta {MAX_COMPARAR} componentes por comparación.</li>
                  <li>Solo se comparan piezas del mismo tipo.</li>
                  <li>Las celdas faltantes se muestran como «Sin dato».</li>
                </ul>
              </div>
            ) : (
              <>
                <div className="comparador-tabla-wrap">
                  <table className="comparador-tabla">
                    <caption className="comparador-tabla-caption">
                      Comparación de {seleccionados.map((c) => c.name).join(', ')}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col" className="comparador-col-etiqueta">
                          Atributo
                        </th>
                        {seleccionados.map((comp) => (
                          <th key={comp.id} scope="col" className="comparador-col-item">
                            <div className="comparador-item-cab">
                              <div className="comparador-item-foto">
                                {comp.image_url ? (
                                  <img
                                    src={fotoUrl(comp.image_url, 160) ?? comp.image_url}
                                    alt=""
                                    loading="lazy"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none'
                                    }}
                                  />
                                ) : (
                                  <span className="material-symbols-outlined" aria-hidden="true">
                                    {iconoTipo}
                                  </span>
                                )}
                              </div>
                              <Link to={`/componente/${comp.id}`} className="comparador-item-nombre">
                                {comp.name}
                              </Link>
                              <span className="comparador-item-marca">
                                {comp.brand ?? 'Sin marca'}
                              </span>
                              <button
                                type="button"
                                className="comparador-item-quitar"
                                onClick={() => quitar(comp.id)}
                                aria-label={`Quitar ${comp.name} de la comparación`}
                                title="Quitar de la comparación"
                              >
                                <span className="material-symbols-outlined" aria-hidden="true">
                                  close
                                </span>
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="comparador-grupo">
                        <th colSpan={seleccionados.length + 1} scope="colgroup">
                          Datos generales
                        </th>
                      </tr>
                      <tr>
                        <th scope="row">Precio de referencia</th>
                        {seleccionados.map((comp) => (
                          <td key={comp.id} className="comparador-celda-precio">
                            {comp.current_price != null ? (
                              <strong>{fmtPrecio(comp.current_price)}</strong>
                            ) : (
                              <span className="comparador-sin-dato">Sin dato</span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row">Nivel de rendimiento</th>
                        {seleccionados.map((comp) => (
                          <td key={comp.id}>
                            {comp.performance_tier != null ? (
                              <NivelBadge tier={comp.performance_tier} />
                            ) : (
                              <span className="comparador-sin-dato">Sin dato</span>
                            )}
                          </td>
                        ))}
                      </tr>

                      {filasBenchmarks.length > 0 && (
                        <>
                          <tr className="comparador-grupo">
                            <th colSpan={seleccionados.length + 1} scope="colgroup">
                              Benchmarks informados en el catálogo
                            </th>
                          </tr>
                          {filasBenchmarks.map((fila) => (
                            <tr key={fila.etiqueta}>
                              <th scope="row">{fila.etiqueta}</th>
                              {fila.valores.map((valor, i) => (
                                <td key={seleccionados[i].id} className="comparador-celda-num">
                                  {valor ?? (
                                    <span className="comparador-sin-dato">Sin dato</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </>
                      )}

                      {filasSpecs.length > 0 && (
                        <>
                          <tr className="comparador-grupo">
                            <th colSpan={seleccionados.length + 1} scope="colgroup">
                              Especificaciones del catálogo
                            </th>
                          </tr>
                          {filasSpecs.map((fila) => (
                            <tr key={fila.etiqueta}>
                              <th scope="row">{fila.etiqueta}</th>
                              {fila.valores.map((valor, i) => (
                                <td key={seleccionados[i].id}>
                                  {valor ?? (
                                    <span className="comparador-sin-dato">Sin dato</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="comparador-nota">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    info
                  </span>
                  <div>
                    <strong>Cómo leer esta tabla</strong>
                    <p>
                      Los puntajes de benchmarks se muestran tal como están
                      cargados en el catálogo, sin conversiones a FPS ni valores
                      estimados. Las especificaciones vacías se indican como «Sin
                      dato». Los precios son de referencia en dólares y pueden
                      cambiar en la tienda.
                    </p>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        <section className="comparador-atajos" aria-label="Otras herramientas">
          <Link to="/simulador" className="comparador-atajo">
            <span className="material-symbols-outlined" aria-hidden="true">
              speed
            </span>
            <span>
              <strong>Simulador de rendimiento</strong>
              <small>Índice 0–100 y cuello de botella probable por áreas.</small>
            </span>
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
          <Link to="/montajes" className="comparador-atajo">
            <span className="material-symbols-outlined" aria-hidden="true">
              desktop_windows
            </span>
            <span>
              <strong>Montajes de la comunidad</strong>
              <small>Mirá builds armadas con piezas reales del catálogo.</small>
            </span>
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
          <Link to="/guias" className="comparador-atajo">
            <span className="material-symbols-outlined" aria-hidden="true">
              menu_book
            </span>
            <span>
              <strong>Guías y análisis</strong>
              <small>Explicaciones para elegir mejor cada componente.</small>
            </span>
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </section>
      </div>
    </div>
  )
}
