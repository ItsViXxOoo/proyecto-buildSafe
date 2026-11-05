import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useComponents } from '../hooks/useComponents'
import { useCompatibility } from '../hooks/useCompatibility'
import { useBuilds } from '../hooks/useBuilds'
import { useAuth } from '../lib/auth-context'
import { buildRecomendacion } from '../lib/recomendacion-core'
import {
  CATEGORIAS,
  CATEGORIA_SLUGS,
  ESENCIALES,
  cargaPsu,
  cuelloBotella,
  esCategoria,
  estadoCandidato,
  evaluarBuild,
  metaCategoria,
  sumaTdp,
  wattsRecomendados,
  type CategoriaSlug,
  type ComponenteCompat,
  type EstadoTipo,
  type Seleccion,
} from '../lib/compat-local'
import { chipsDeCategoria } from './chips'
import { ModalAutoCompletar, type InputAutoCompletar } from './ModalAutoCompletar'

type FilaCompat = { severity: string; message: string; rule_id: string | null }

const PAGINA = 25
const SIN_COMPONENTES: ComponenteCompat[] = []

const fmt = (valor: number | null | undefined) =>
  valor == null ? '—' : `$${valor.toLocaleString('es-CL')}`

const iconoEstado: Record<EstadoTipo, string> = {
  incompatible: 'cancel',
  advertencia: 'warning',
  compatible: 'check_circle',
  seleccionado: 'check_circle',
  pendiente: 'info',
}

function listarNombres(nombres: string[]): string {
  if (nombres.length === 0) return ''
  if (nombres.length === 1) return nombres[0]
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
}

function subtitulo(c: ComponenteCompat, slug: CategoriaSlug): string {
  const s = (c.specs ?? {}) as Record<string, unknown>
  const txt = (clave: string) => (typeof s[clave] === 'string' ? (s[clave] as string) : '')
  const num = (clave: string) => (typeof s[clave] === 'number' ? (s[clave] as number) : null)
  const partes: string[] = []

  switch (slug) {
    case 'cpu': {
      const cores = num('cores')
      const threads = num('threads')
      const frecuencia = num('frequency')
      if (cores) partes.push(`${cores} núcleos`)
      if (threads) partes.push(`${threads} hilos`)
      if (frecuencia) partes.push(`${(frecuencia / 1000).toFixed(1)} GHz base`)
      if (c.tdp_w) partes.push(`${c.tdp_w} W TDP`)
      break
    }
    case 'motherboard': {
      if (c.chipset) partes.push(c.chipset)
      if (c.form_factor) partes.push(c.form_factor)
      if (c.socket) partes.push(c.socket)
      if (c.ram_type) partes.push(c.ram_type)
      if (c.memory_slots) partes.push(`${c.memory_slots} slots RAM`)
      break
    }
    case 'ram': {
      if (c.capacity_gb) partes.push(`${c.capacity_gb} GB`)
      if (c.ram_type && c.speed_mts) partes.push(`${c.ram_type} ${c.speed_mts} MT/s`)
      if (c.ram_modules) partes.push(`${c.ram_modules} módulo${c.ram_modules > 1 ? 's' : ''}`)
      break
    }
    case 'gpu': {
      if (txt('vram')) partes.push(txt('vram'))
      if (c.gpu_len_mm) partes.push(`${c.gpu_len_mm} mm`)
      if (c.tdp_w) partes.push(`${c.tdp_w} W`)
      break
    }
    case 'storage': {
      if (c.capacity_gb) partes.push(`${c.capacity_gb} GB`)
      if (txt('type_name')) partes.push(txt('type_name'))
      if (txt('bus_unicode')) partes.push(txt('bus_unicode'))
      break
    }
    case 'psu': {
      if (c.psu_watts) partes.push(`${c.psu_watts} W`)
      if (txt('certification_unicode')) partes.push(txt('certification_unicode'))
      if (s['is_modular'] === true) partes.push('Modular')
      break
    }
    case 'case': {
      const ff = c.supported_form_factors ?? []
      if (ff.length > 0) partes.push(ff.join(' / '))
      if (c.max_gpu_len_mm) partes.push(`GPU ≤ ${c.max_gpu_len_mm} mm`)
      if (c.max_cooler_height_mm) partes.push(`Cooler ≤ ${c.max_cooler_height_mm} mm`)
      break
    }
    case 'cooler': {
      if (txt('type_name')) partes.push(txt('type_name'))
      if (c.cooler_height_mm) partes.push(`${c.cooler_height_mm} mm`)
      if (c.cooler_sockets?.length) partes.push(`${c.cooler_sockets.length} sockets`)
      break
    }
  }

  return partes.length > 0 ? partes.join(' · ') : (c.brand ?? '')
}

export function BuilderAvanzadoPage() {
  const { types, components, loading, error } = useComponents()
  const { preview, check } = useCompatibility()
  const { createBuild, addComponent } = useBuilds()
  const { user, showToast } = useAuth()

  const [seleccion, setSeleccion] = useState<Seleccion>({})
  const [categoria, setCategoria] = useState<CategoriaSlug>('cpu')
  const [busqueda, setBusqueda] = useState('')
  const [chipsActivos, setChipsActivos] = useState<string[]>([])
  const [soloCompatibles, setSoloCompatibles] = useState(false)
  const [mostrar, setMostrar] = useState(PAGINA)

  const [rpcRows, setRpcRows] = useState<FilaCompat[] | null>(null)
  const [validando, setValidando] = useState(false)
  const [detallesAbiertos, setDetallesAbiertos] = useState(false)

  const [modalAuto, setModalAuto] = useState(false)
  const [autoError, setAutoError] = useState<string | null>(null)
  const [presupuestoAuto, setPresupuestoAuto] = useState<number | null>(null)
  const [relajaciones, setRelajaciones] = useState<string[]>([])

  const [guardando, setGuardando] = useState(false)
  const [confirmacion, setConfirmacion] = useState<FilaCompat[] | null>(null)
  const [guardada, setGuardada] = useState<{ id: string; title: string } | null>(null)
  const [guardarError, setGuardarError] = useState<string | null>(null)

  // ── Catálogo ────────────────────────────────────────────────────
  const pool = useMemo(
    () => components as unknown as ComponenteCompat[],
    [components],
  )

  const porCategoria = useMemo(() => {
    const mapa = new Map<CategoriaSlug, ComponenteCompat[]>()
    for (const slug of CATEGORIA_SLUGS) mapa.set(slug, [])
    const slugPorTipo = new Map(types.map((t) => [t.id, t.slug]))
    for (const comp of pool) {
      const slug = slugPorTipo.get(comp.type_id)
      if (slug && esCategoria(slug)) mapa.get(slug)!.push(comp)
    }
    return mapa
  }, [pool, types])

  const tiposCore = useMemo(
    () => types.map((t) => ({ id: t.id, slug: t.slug })),
    [types],
  )

  const compsCategoria = porCategoria.get(categoria) ?? SIN_COMPONENTES
  const chips = useMemo(
    () => chipsDeCategoria(categoria, compsCategoria),
    [categoria, compsCategoria],
  )

  // ── Derivados de la selección ───────────────────────────────────
  const partes = useMemo(
    () =>
      CATEGORIA_SLUGS.flatMap((slug) => {
        const comp = seleccion[slug]
        return comp ? [{ id: comp.id, quantity: 1 }] : []
      }),
    [seleccion],
  )
  const clavePartes = partes.map((p) => p.id).join('|')

  const faltantes = ESENCIALES.filter((slug) => !seleccion[slug])
  const completo = faltantes.length === 0

  const total = CATEGORIA_SLUGS.reduce(
    (acc, slug) => acc + (seleccion[slug]?.current_price ?? 0),
    0,
  )
  const totalSeleccionados = CATEGORIA_SLUGS.filter((slug) => seleccion[slug]).length

  const consumo = sumaTdp(seleccion)
  const wattsSugeridos = wattsRecomendados(seleccion)
  const carga = cargaPsu(seleccion)
  const botella = cuelloBotella(seleccion)

  const violacionesLocales = useMemo(() => evaluarBuild(seleccion), [seleccion])
  const evaluacion: FilaCompat[] =
    rpcRows ??
    violacionesLocales.map((v) => ({
      severity: v.severity,
      message: v.message,
      rule_id: v.ruleId,
    }))

  const incompatibilidades = evaluacion.filter((r) => r.severity === 'error')
  const advertencias = evaluacion.filter((r) => r.severity === 'warning')

  // ── Validación en vivo (RPC real, con debounce) ─────────────────
  useEffect(() => {
    if (!completo) {
      setRpcRows(null)
      setValidando(false)
      return
    }
    let stale = false
    setValidando(true)
    const timer = setTimeout(() => {
      preview(partes)
        .then((rows) => {
          if (!stale) setRpcRows(rows as FilaCompat[])
        })
        .catch(() => {
          if (!stale) setRpcRows([])
        })
        .finally(() => {
          if (!stale) setValidando(false)
        })
    }, 450)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [completo, clavePartes, partes, preview])

  // ── Filtros ─────────────────────────────────────────────────────
  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    let lista = compsCategoria
    if (q) {
      lista = lista.filter((c) => `${c.name} ${c.brand ?? ''}`.toLowerCase().includes(q))
    }
    const activos = chips.filter((chip) => chipsActivos.includes(chip.id))
    if (activos.length > 0) {
      lista = lista.filter((c) => activos.every((chip) => chip.test(c)))
    }
    if (soloCompatibles) {
      lista = lista.filter(
        (c) => estadoCandidato(categoria, c, seleccion).tipo !== 'incompatible',
      )
    }
    const elegido = seleccion[categoria]?.id
    return [...lista].sort((a, b) => {
      if (a.id === elegido) return -1
      if (b.id === elegido) return 1
      return (a.current_price ?? Infinity) - (b.current_price ?? Infinity)
    })
  }, [compsCategoria, busqueda, chips, chipsActivos, soloCompatibles, categoria, seleccion])

  const visibles = filtrados.slice(0, mostrar)
  const restantes = filtrados.length - visibles.length

  // ── Acciones ────────────────────────────────────────────────────
  function cambiarCategoria(slug: CategoriaSlug) {
    setCategoria(slug)
    setChipsActivos([])
    setBusqueda('')
    setMostrar(PAGINA)
  }

  function elegir(comp: ComponenteCompat) {
    setSeleccion((prev) => ({ ...prev, [categoria]: comp }))
    setGuardada(null)
  }

  function quitar(slug: CategoriaSlug) {
    setSeleccion((prev) => {
      const next = { ...prev }
      delete next[slug]
      return next
    })
    setGuardada(null)
  }

  function alternarChip(id: string) {
    setChipsActivos((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    )
    setMostrar(PAGINA)
  }

  function aplicarAutoCompletar(input: InputAutoCompletar) {
    setAutoError(null)
    const res = buildRecomendacion(
      {
        presupuesto: input.presupuesto,
        uso: input.uso,
        resolucion: input.resolucion,
        detalles: { rgb: false, wifi: false, overclock: false, prioridad: 'equilibrio' },
      },
      pool,
      tiposCore,
    )
    if (res.items.length === 0) {
      setAutoError('No encontramos una combinación válida con ese presupuesto. Prueba con un monto mayor.')
      return
    }
    const siguiente: Seleccion = {}
    for (const item of res.items) {
      if (!esCategoria(item.tipoSlug)) continue
      const comp = pool.find((c) => c.id === item.componente.id)
      if (comp) siguiente[item.tipoSlug] = comp
    }
    setSeleccion(siguiente)
    setPresupuestoAuto(input.presupuesto)
    setRelajaciones(res.relajaciones)
    setGuardada(null)
    setModalAuto(false)
    showToast('Sugerencias aplicadas')
  }

  async function validarAhora() {
    if (!completo) {
      cambiarCategoria(faltantes[0])
      return
    }
    setValidando(true)
    try {
      const rows = await preview(partes)
      setRpcRows(rows as FilaCompat[])
    } catch {
      /* el panel de detalles mostrará lo que haya */
    } finally {
      setValidando(false)
    }
    setDetallesAbiertos(true)
  }

  async function ejecutarGuardado() {
    if (!user) return
    setGuardando(true)
    setGuardarError(null)
    try {
      const fecha = new Date().toLocaleDateString('es-CL', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
      const titulo = `Modo Avanzado · ${totalSeleccionados} componentes · ${fmt(total)} (${fecha})`
      const descripcion =
        presupuestoAuto !== null
          ? `Modo Avanzado · Auto-completado con presupuesto ${fmt(presupuestoAuto)}`
          : 'Modo Avanzado · Selección manual'
      const build = await createBuild({ title: titulo, description: descripcion })
      for (const slug of CATEGORIA_SLUGS) {
        const comp = seleccion[slug]
        if (!comp) continue
        await addComponent(build.id, comp.id, comp.type_id, comp.current_price ?? undefined)
      }
      await check(build.id)
      setGuardada({ id: build.id, title: titulo })
      setConfirmacion(null)
      showToast('Build guardada correctamente')
    } catch (e) {
      setGuardarError(e instanceof Error ? e.message : String(e))
    } finally {
      setGuardando(false)
    }
  }

  async function intentarGuardar() {
    if (!user || totalSeleccionados === 0) return
    setGuardarError(null)
    setGuardando(true)
    try {
      const rows = (await preview(partes)) as FilaCompat[]
      const errores = rows.filter((r) => r.severity === 'error')
      if (completo) setRpcRows(rows)
      if (errores.length > 0) {
        setGuardando(false)
        setConfirmacion(errores)
        return
      }
      await ejecutarGuardado()
    } catch (e) {
      setGuardarError(e instanceof Error ? e.message : String(e))
      setGuardando(false)
    }
  }

  const badgeResumen = (() => {
    if (!completo) return { clase: 'incompleto', texto: 'Incompleto' }
    if (validando) return { clase: 'validando', texto: 'Validando...' }
    if (incompatibilidades.length > 0) {
      return {
        clase: 'error',
        texto: `${incompatibilidades.length} incompatibilidad${incompatibilidades.length > 1 ? 'es' : ''}`,
      }
    }
    if (advertencias.length > 0) {
      return {
        clase: 'warning',
        texto: `${advertencias.length} advertencia${advertencias.length > 1 ? 's' : ''}`,
      }
    }
    return { clase: 'ok', texto: 'Compatible' }
  })()

  return (
    <div className="avanzado-page">
      <div className="avanzado-topbar">
        <div>
          <p className="avanzado-eyebrow">PC Builder</p>
          <h1>Selección de Componentes</h1>
          <p className="avanzado-subtitulo">
            Elige pieza por pieza. Validamos cada cambio contra el motor de compatibilidad.
          </p>
        </div>
        <div className="avanzado-topbar-derecha">
          <div className="avanzado-tabs" role="tablist" aria-label="Modo del PC Builder">
            <Link to="/builder-rapido/presupuesto" className="avanzado-tab">
              <span className="material-symbols-outlined">bolt</span>
              Básico
            </Link>
            <span className="avanzado-tab activo" role="tab" aria-selected="true">
              <span className="material-symbols-outlined">tune</span>
              Avanzado
            </span>
          </div>
          <button
            type="button"
            className="avanzado-autocompletar"
            onClick={() => {
              setAutoError(null)
              setModalAuto(true)
            }}
          >
            <span className="material-symbols-outlined">magic_button</span>
            Auto-completar sugerencias
          </button>
        </div>
      </div>

      {relajaciones.length > 0 && (
        <div className="avanzado-nota">
          <span className="material-symbols-outlined">info</span>
          <div>
            <strong>Sugerencias aplicadas con ajustes de presupuesto:</strong>
            <ul>
              {relajaciones.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="avanzado-nota-cerrar"
            aria-label="Cerrar nota"
            onClick={() => setRelajaciones([])}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      )}

      <div className="avanzado-layout">
        {/* Navegación por categoría */}
        <aside className="avanzado-categorias" aria-label="Categorías de componentes">
          {CATEGORIAS.map((cat) => {
            const elegido = Boolean(seleccion[cat.slug])
            return (
              <button
                key={cat.slug}
                type="button"
                className={`avanzado-categoria${cat.slug === categoria ? ' activa' : ''}`}
                onClick={() => cambiarCategoria(cat.slug)}
                aria-current={cat.slug === categoria ? 'true' : undefined}
              >
                <span className="material-symbols-outlined">{cat.icono}</span>
                <span className="avanzado-categoria-label">{cat.label}</span>
                {elegido && (
                  <span className="material-symbols-outlined avanzado-categoria-check">
                    check_circle
                  </span>
                )}
              </button>
            )
          })}
        </aside>

        {/* Tabla del catálogo */}
        <section className="avanzado-card" aria-label={metaCategoria(categoria).label}>
          <div className="avanzado-card-header">
            <div>
              <h2>{metaCategoria(categoria).label}</h2>
              <p>{metaCategoria(categoria).descripcion}</p>
            </div>
            <span className="avanzado-contador">
              {filtrados.length} de {compsCategoria.length}
            </span>
          </div>

          <div className="avanzado-filtros">
            <div className="avanzado-chips">
              {chips.length === 0 && (
                <span className="avanzado-sin-chips">Sin filtros para esta categoría</span>
              )}
              {chips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  className={`avanzado-chip${chipsActivos.includes(chip.id) ? ' activo' : ''}`}
                  onClick={() => alternarChip(chip.id)}
                >
                  {chip.label}
                  {chipsActivos.includes(chip.id) && (
                    <span className="material-symbols-outlined">close</span>
                  )}
                </button>
              ))}
              {chipsActivos.length > 0 && (
                <button
                  type="button"
                  className="avanzado-chip-limpiar"
                  onClick={() => {
                    setChipsActivos([])
                    setMostrar(PAGINA)
                  }}
                >
                  Limpiar
                </button>
              )}
            </div>

            <div className="avanzado-filtros-herramientas">
              <label className="avanzado-busqueda">
                <span className="material-symbols-outlined">search</span>
                <input
                  type="search"
                  value={busqueda}
                  placeholder="Buscar por nombre o marca..."
                  onChange={(e) => {
                    setBusqueda(e.target.value)
                    setMostrar(PAGINA)
                  }}
                />
              </label>
              <label className="avanzado-toggle">
                <input
                  type="checkbox"
                  checked={soloCompatibles}
                  onChange={(e) => {
                    setSoloCompatibles(e.target.checked)
                    setMostrar(PAGINA)
                  }}
                />
                Solo compatibles
              </label>
            </div>
          </div>

          <div className="avanzado-tabla">
            <div className="avanzado-tabla-cabecera" role="row">
              <span>Componente</span>
              <span>Estado</span>
              <span>Precio</span>
              <span aria-hidden="true" />
            </div>

            {loading && (
              <div className="avanzado-estado-vacio">
                <span className="material-symbols-outlined icon-spin">autorenew</span>
                <p>Cargando catálogo...</p>
              </div>
            )}

            {!loading && error && (
              <div className="avanzado-estado-vacio error">
                <span className="material-symbols-outlined">error</span>
                <p>No se pudo cargar el catálogo: {error}</p>
              </div>
            )}

            {!loading && !error && visibles.length === 0 && (
              <div className="avanzado-estado-vacio">
                <span className="material-symbols-outlined">search_off</span>
                <p>Sin resultados con estos filtros.</p>
              </div>
            )}

            {!loading &&
              !error &&
              visibles.map((comp) => {
                const estado = estadoCandidato(categoria, comp, seleccion)
                const elegido = seleccion[categoria]?.id === comp.id
                return (
                  <div
                    key={comp.id}
                    className={`avanzado-fila ${estado.tipo}${elegido ? ' elegida' : ''}`}
                  >
                    <button
                      type="button"
                      className="avanzado-fila-principal"
                      onClick={() => elegir(comp)}
                      title={estado.detalle ?? comp.name}
                    >
                      <span className="avanzado-fila-nombre">{comp.name}</span>
                      <span className="avanzado-fila-sub">{subtitulo(comp, categoria)}</span>
                    </button>
                    <span className={`avanzado-badge ${estado.tipo}`} title={estado.detalle}>
                      <span className="material-symbols-outlined">
                        {iconoEstado[estado.tipo]}
                      </span>
                      {estado.etiqueta}
                    </span>
                    <span className="avanzado-fila-precio">{fmt(comp.current_price)}</span>
                    <button
                      type="button"
                      className={`avanzado-add${elegido ? ' elegido' : ''}`}
                      onClick={() => elegir(comp)}
                      disabled={elegido}
                    >
                      <span className="material-symbols-outlined">
                        {elegido ? 'check' : 'add'}
                      </span>
                      {elegido ? 'Añadido' : 'Añadir'}
                    </button>
                  </div>
                )
              })}

            {restantes > 0 && (
              <button
                type="button"
                className="avanzado-mas"
                onClick={() => setMostrar((n) => n + PAGINA)}
              >
                Mostrar {Math.min(PAGINA, restantes)} más ({restantes} restantes)
              </button>
            )}
          </div>
        </section>

        {/* Resumen de montaje */}
        <aside className="avanzado-resumen" aria-label="Resumen del montaje">
          <div className="avanzado-resumen-card">
            <div className="avanzado-resumen-header">
              <h2>Resumen de Montaje</h2>
              <span className={`avanzado-resumen-badge ${badgeResumen.clase}`}>
                <span className="material-symbols-outlined">
                  {badgeResumen.clase === 'ok'
                    ? 'verified'
                    : badgeResumen.clase === 'error'
                      ? 'cancel'
                      : badgeResumen.clase === 'warning'
                        ? 'warning'
                        : 'pending'}
                </span>
                {badgeResumen.texto}
              </span>
            </div>

            <button
              type="button"
              className="avanzado-ver-detalles"
              onClick={() => setDetallesAbiertos(true)}
            >
              Ver detalles de compatibilidad
              <span className="material-symbols-outlined">chevron_right</span>
            </button>

            <div className="avanzado-metricas">
              <div className="avanzado-metrica">
                <div className="avanzado-metrica-icono">
                  <span className="material-symbols-outlined">bolt</span>
                </div>
                <div>
                  <span className="avanzado-metrica-label">Consumo Est.</span>
                  <strong>{consumo > 0 ? `${consumo} W` : '—'}</strong>
                  <small>Fuente sugerida: {wattsSugeridos > 0 ? `${wattsSugeridos} W` : '—'}</small>
                </div>
              </div>

              <div className="avanzado-metrica">
                <div className="avanzado-metrica-icono">
                  <span className="material-symbols-outlined">speed</span>
                </div>
                <div>
                  <span className="avanzado-metrica-label">Cuello de Botella</span>
                  <strong>{botella.etiqueta}</strong>
                  <small>{botella.detalle}</small>
                </div>
              </div>

              {carga && (
                <div className="avanzado-carga">
                  <div className="avanzado-carga-top">
                    <span>Carga de la fuente</span>
                    <strong className={carga.tipo}>{carga.porcentaje}%</strong>
                  </div>
                  <div className="avanzado-carga-barra">
                    <span
                      className={carga.tipo}
                      style={{ width: `${Math.min(100, carga.porcentaje)}%` }}
                    />
                  </div>
                  <small className={carga.tipo}>{carga.etiqueta}</small>
                </div>
              )}
            </div>

            <p
              className={`avanzado-hint${
                faltantes.length === 0 && incompatibilidades.length === 0 && advertencias.length === 0
                  ? ' ok'
                  : ''
              }`}
            >
              {faltantes.length > 0
                ? `Falta añadir ${listarNombres(
                    faltantes.map((slug) => metaCategoria(slug).labelCorto),
                  )} para poder validar el montaje completo.`
                : incompatibilidades.length > 0
                  ? 'Hay incompatibilidades en el montaje: revisa los detalles antes de guardar.'
                  : advertencias.length > 0
                    ? 'El build funciona, pero revisa las advertencias antes de comprar.'
                    : 'Todas las piezas seleccionadas son compatibles.'}
            </p>

            <div className="avanzado-seleccion">
              {CATEGORIAS.map((cat) => {
                const comp = seleccion[cat.slug]
                if (!comp) return null
                return (
                  <div key={cat.slug} className="avanzado-seleccion-item">
                    <span className="material-symbols-outlined">{cat.icono}</span>
                    <div className="avanzado-seleccion-info">
                      <span className="avanzado-seleccion-cat">{cat.labelCorto}</span>
                      <span className="avanzado-seleccion-nombre" title={comp.name}>
                        {comp.name}
                      </span>
                    </div>
                    <span className="avanzado-seleccion-precio">{fmt(comp.current_price)}</span>
                    <button
                      type="button"
                      className="avanzado-seleccion-quitar"
                      aria-label={`Quitar ${cat.labelCorto}`}
                      onClick={() => quitar(cat.slug)}
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>
                )
              })}

              {faltantes.map((slug) => (
                <button
                  key={slug}
                  type="button"
                  className="avanzado-add-faltante"
                  onClick={() => cambiarCategoria(slug)}
                >
                  <span className="material-symbols-outlined">add</span>
                  Añadir {metaCategoria(slug).label}
                </button>
              ))}
            </div>

            <div className="avanzado-total">
              <span>Precio Total</span>
              <strong>{fmt(total)}</strong>
            </div>

            <div className="avanzado-acciones">
              <button
                type="button"
                className="avanzado-btn avanzado-btn-outline"
                onClick={validarAhora}
                disabled={validando}
              >
                <span className={`material-symbols-outlined${validando ? ' icon-spin' : ''}`}>
                  {validando ? 'autorenew' : 'fact_check'}
                </span>
                Validar compatibilidad
              </button>
              <button
                type="button"
                className="avanzado-btn avanzado-btn-primario"
                onClick={intentarGuardar}
                disabled={guardando || !user || totalSeleccionados === 0}
              >
                <span className={`material-symbols-outlined${guardando ? ' icon-spin' : ''}`}>
                  {guardando ? 'autorenew' : 'save'}
                </span>
                {guardando ? 'Guardando...' : 'Guardar build'}
              </button>
              {!user && (
                <p className="avanzado-login-hint">
                  <Link to="/login">Inicia sesión</Link> para guardar tu build.
                </p>
              )}
            </div>

            {guardada && (
              <div className="avanzado-mensaje ok">
                <span className="material-symbols-outlined">check_circle</span>
                <div>
                  <strong>Build guardada</strong>
                  <p>{guardada.title}</p>
                  <button
                    type="button"
                    className="avanzado-link"
                    onClick={() => {
                      setSeleccion({})
                      setGuardada(null)
                      setPresupuestoAuto(null)
                      setRelajaciones([])
                    }}
                  >
                    Empezar otra build
                  </button>
                </div>
              </div>
            )}

            {guardarError && (
              <div className="avanzado-mensaje error">
                <span className="material-symbols-outlined">error</span>
                <p>No se pudo guardar: {guardarError}</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {modalAuto && (
        <ModalAutoCompletar
          onCerrar={() => setModalAuto(false)}
          onAplicar={aplicarAutoCompletar}
          error={autoError}
        />
      )}

      {detallesAbiertos && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Detalles de compatibilidad"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetallesAbiertos(false)
          }}
        >
          <div className="modal-card avanzado-modal-detalles">
            <div className="modal-header">
              <div>
                <h3>Detalles de compatibilidad</h3>
                <p>
                  {!completo
                    ? 'Completa los componentes esenciales para una validación real.'
                    : validando
                      ? 'Validando contra el motor...'
                      : 'Resultado del motor de compatibilidad (RPC).'}
                </p>
              </div>
              <button
                type="button"
                className="modal-cerrar"
                onClick={() => setDetallesAbiertos(false)}
                aria-label="Cerrar"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="avanzado-detalles-lista">
              {evaluacion.length === 0 && (
                <div className="avanzado-detalle ok">
                  <span className="material-symbols-outlined">verified</span>
                  <p>
                    {completo
                      ? 'Sin incompatibilidades ni advertencias detectadas.'
                      : 'Aún no hay datos suficientes para validar el montaje.'}
                  </p>
                </div>
              )}
              {evaluacion.map((fila, i) => (
                <div
                  key={`${fila.rule_id ?? 'libre'}-${i}`}
                  className={`avanzado-detalle ${fila.severity}`}
                >
                  <span className="material-symbols-outlined">
                    {fila.severity === 'error' ? 'cancel' : 'warning'}
                  </span>
                  <p>{fila.message}</p>
                </div>
              ))}
            </div>
            <div className="avanzado-modal-footer">
              <button
                type="button"
                className="avanzado-btn avanzado-btn-ghost"
                onClick={() => setDetallesAbiertos(false)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmacion && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar guardado con incompatibilidades"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmacion(null)
          }}
        >
          <div className="modal-card avanzado-modal-confirmar">
            <div className="modal-header">
              <div>
                <h3>El build tiene incompatibilidades</h3>
                <p>Puedes guardarlo igual, pero revisa estos puntos antes de comprar.</p>
              </div>
              <button
                type="button"
                className="modal-cerrar"
                onClick={() => setConfirmacion(null)}
                aria-label="Cerrar"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="avanzado-detalles-lista">
              {confirmacion.map((fila, i) => (
                <div key={`${fila.rule_id ?? 'libre'}-${i}`} className="avanzado-detalle error">
                  <span className="material-symbols-outlined">cancel</span>
                  <p>{fila.message}</p>
                </div>
              ))}
              {guardarError && (
                <div className="avanzado-detalle error">
                  <span className="material-symbols-outlined">error</span>
                  <p>No se pudo guardar: {guardarError}</p>
                </div>
              )}
            </div>
            <div className="avanzado-modal-footer">
              <button
                type="button"
                className="avanzado-btn avanzado-btn-ghost"
                onClick={() => setConfirmacion(null)}
              >
                Volver a revisar
              </button>
              <button
                type="button"
                className="avanzado-btn avanzado-btn-peligro"
                onClick={ejecutarGuardado}
                disabled={guardando}
              >
                <span className="material-symbols-outlined">warning</span>
                Guardar de todos modos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
