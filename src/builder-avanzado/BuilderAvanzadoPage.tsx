import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useComponents } from '../hooks/useComponents'
import { useCompatibility } from '../hooks/useCompatibility'
import { useBuilds } from '../hooks/useBuilds'
import { useAuth } from '../lib/auth-context'
import { fmtPrecio } from '../lib/formato'
import { useFocoModal } from '../lib/useFocoModal'
import { buildRecomendacion } from '../lib/recomendacion-core'
import { calcularBalance, sugerirMejora, type Escenario } from '../lib/balance'
import {
  CATEGORIA_SLUGS,
  ESENCIALES,
  cargaPsu,
  esAvisoDeDatosTexto,
  esCategoria,
  estadoCandidato,
  estadosDeSlots,
  evaluarBuild,
  evaluarCandidato,
  mensajeLegible,
  metaCategoria,
  sumaTdp,
  wattsRecomendados,
  type CategoriaSlug,
  type ComponenteCompat,
  type EstadoTipo,
  type Seleccion,
} from '../lib/compat-local'
import { CategoriasNav } from './CategoriasNav'
import { ComponenteDetalleDrawer } from './ComponenteDetalleDrawer'
import { ComponenteFoto } from './ComponenteFoto'
import { ResumenMontaje } from './ResumenMontaje'
import { chipsDeCategoria } from './chips'
import { ModalAutoCompletar, type InputAutoCompletar } from './ModalAutoCompletar'
import { ModalTituloBuild } from './ModalTituloBuild'
import {
  ORDEN_RECOMENDADO,
  PRERREQUISITOS,
  cumpleRestricciones,
  restriccionesDeCategoria,
  siguienteCategoria,
} from './restricciones'
import {
  guardarEstadoAvanzado,
  leerEstadoAvanzado,
  limpiarEstadoAvanzado,
} from './usePersistenciaAvanzado'

type FilaCompat = {
  severity: string
  message: string
  rule_id: string | null
  /** Aviso por un dato que el catálogo no informa (no es advertencia real). */
  dato?: boolean
}
type Orden = 'recomendados' | 'precio-asc' | 'precio-desc'

const PAGINA = 25
const SIN_COMPONENTES: ComponenteCompat[] = []

const fmt = fmtPrecio

const iconoEstado: Record<EstadoTipo, string> = {
  incompatible: 'cancel',
  advertencia: 'warning',
  'sin-datos': 'info',
  compatible: 'check_circle',
  seleccionado: 'check_circle',
  pendiente: 'info',
}

const PESO_ESTADO: Record<EstadoTipo, number> = {
  seleccionado: 0,
  compatible: 1,
  'sin-datos': 2,
  pendiente: 3,
  advertencia: 4,
  incompatible: 5,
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
  const {
    createBuild,
    addComponent,
    updateBuild,
    syncComponents,
    componentsOf,
    builds,
    loading: buildsLoading,
  } = useBuilds()
  const { user, showToast } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const editId = searchParams.get('build')

  const [seleccion, setSeleccion] = useState<Seleccion>({})
  const [categoria, setCategoria] = useState<CategoriaSlug>('cpu')
  const [busqueda, setBusqueda] = useState('')
  const [chipsActivos, setChipsActivos] = useState<string[]>([])
  const [soloCompatibles, setSoloCompatibles] = useState(true)
  const [verTodas, setVerTodas] = useState(false)
  const [autoAvance, setAutoAvance] = useState(true)
  const [orden, setOrden] = useState<Orden>('recomendados')
  const [mostrar, setMostrar] = useState(PAGINA)
  const [restaurado, setRestaurado] = useState(false)

  const [detalle, setDetalle] = useState<ComponenteCompat | null>(null)
  const [forzar, setForzar] = useState<ComponenteCompat | null>(null)
  const [escenario, setEscenario] = useState<Escenario>('mixto')

  const [rpcRows, setRpcRows] = useState<FilaCompat[] | null>(null)
  const [rpcFallo, setRpcFallo] = useState(false)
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

  // Edición de una build guardada (?build=<id>).
  const [tituloBuild, setTituloBuild] = useState('')
  const [piezasConservadas, setPiezasConservadas] = useState(0)
  const [tiposProtegidos, setTiposProtegidos] = useState<string[]>([])
  const [cargandoEdicion, setCargandoEdicion] = useState(Boolean(editId))
  const [edicionCargada, setEdicionCargada] = useState(false)
  const [modalTitulo, setModalTitulo] = useState(false)

  const refDetalles = useRef<HTMLDivElement>(null)
  const refForzar = useRef<HTMLDivElement>(null)
  const refConfirmacion = useRef<HTMLDivElement>(null)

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
  const balance = useMemo(
    () => calcularBalance(seleccion, escenario),
    [seleccion, escenario],
  )

  // La mejora sugerida debe ser compatible con el resto del montaje: se filtra
  // con el mismo motor que pinta las filas del catálogo.
  const mejora = useMemo(() => {
    if (balance.estado !== 'cpu' && balance.estado !== 'gpu') return null
    const cat = balance.estado
    const candidatos = (porCategoria.get(cat) ?? []).filter(
      (c) => estadoCandidato(cat, c, seleccion).tipo === 'compatible',
    )
    return sugerirMejora(balance, seleccion, candidatos)
  }, [balance, porCategoria, seleccion])

  const estados = useMemo(() => estadosDeSlots(seleccion), [seleccion])

  const violacionesLocales = useMemo(() => evaluarBuild(seleccion), [seleccion])
  // Si el RPC falla caemos al espejo local (nunca a una lista vacía: eso
  // ocultaría incompatibilidades reales y mostraría "Compatible" en falso).
  const evaluacion: FilaCompat[] = (
    rpcRows ??
    violacionesLocales.map((v) => ({
      severity: v.severity,
      message: v.message,
      rule_id: v.ruleId,
    }))
  ).map((fila) => ({ ...fila, dato: esAvisoDeDatosTexto(fila.message) }))

  const incompatibilidades = evaluacion.filter((r) => r.severity === 'error')
  const advertencias = evaluacion.filter((r) => r.severity === 'warning' && !r.dato)
  const notasDatos = evaluacion.filter((r) => r.dato)

  // ── Restricciones y filtros ─────────────────────────────────────
  const restricciones = useMemo(
    () => restriccionesDeCategoria(categoria, seleccion),
    [categoria, seleccion],
  )

  const evaluados = useMemo(
    () =>
      compsCategoria.map((comp) => ({
        comp,
        estado: estadoCandidato(categoria, comp, seleccion),
      })),
    [compsCategoria, categoria, seleccion],
  )

  const trasFiltros = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    const activos = chips.filter((chip) => chipsActivos.includes(chip.id))
    return evaluados.filter(({ comp }) => {
      if (q && !`${comp.name} ${comp.brand ?? ''}`.toLowerCase().includes(q)) return false
      if (activos.length > 0 && !activos.every((chip) => chip.test(comp))) return false
      return true
    })
  }, [evaluados, busqueda, chips, chipsActivos])

  const compatiblesRestriccion = useMemo(
    () =>
      restricciones.length === 0
        ? trasFiltros
        : trasFiltros.filter(({ comp }) => cumpleRestricciones(comp, restricciones)),
    [trasFiltros, restricciones],
  )

  const hayCompatiblesRestriccion = useMemo(
    () =>
      restricciones.length === 0 ||
      evaluados.some(({ comp }) => cumpleRestricciones(comp, restricciones)),
    [evaluados, restricciones],
  )

  // Si la build no deja ninguna opción (p. ej. un socket sin placas en el
  // catálogo), no dejamos la vista vacía: mostramos todo con el motivo.
  const sinOpcionesCompatibles =
    restricciones.length > 0 && !hayCompatiblesRestriccion

  const bloqueadas = trasFiltros.length - compatiblesRestriccion.length

  const candidatos = useMemo(
    () =>
      verTodas || sinOpcionesCompatibles || restricciones.length === 0
        ? trasFiltros
        : compatiblesRestriccion,
    [trasFiltros, compatiblesRestriccion, restricciones.length, sinOpcionesCompatibles, verTodas],
  )

  const filtroCompatibles = soloCompatibles && !sinOpcionesCompatibles

  const incompatiblesOcultas = useMemo(
    () =>
      filtroCompatibles
        ? candidatos.filter(({ estado }) => estado.tipo === 'incompatible').length
        : 0,
    [candidatos, filtroCompatibles],
  )

  const filtrados = useMemo(() => {
    const lista = candidatos.filter(
      ({ estado }) => !filtroCompatibles || estado.tipo !== 'incompatible',
    )
    return [...lista].sort((a, b) => {
      if (orden === 'precio-asc' || orden === 'precio-desc') {
        const pa = a.comp.current_price ?? Number.POSITIVE_INFINITY
        const pb = b.comp.current_price ?? Number.POSITIVE_INFINITY
        return orden === 'precio-asc' ? pa - pb : pb - pa
      }
      const porEstado = PESO_ESTADO[a.estado.tipo] - PESO_ESTADO[b.estado.tipo]
      if (porEstado !== 0) return porEstado
      return (
        (a.comp.current_price ?? Number.POSITIVE_INFINITY) -
        (b.comp.current_price ?? Number.POSITIVE_INFINITY)
      )
    })
  }, [candidatos, filtroCompatibles, orden])

  const visibles = filtrados.slice(0, mostrar)
  const restantes = filtrados.length - visibles.length

  const pasoActual = ORDEN_RECOMENDADO.indexOf(categoria) + 1
  const faltanPrereq = (PRERREQUISITOS[categoria] ?? []).filter((slug) => !seleccion[slug])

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
          if (stale) return
          setRpcRows(rows as FilaCompat[])
          setRpcFallo(false)
        })
        .catch(() => {
          if (stale) return
          // Sin RPC seguimos validando con el motor local, avisando en la UI.
          setRpcRows(null)
          setRpcFallo(true)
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

  // ── Persistencia de la selección (sessionStorage) ───────────────
  useEffect(() => {
    // En edición manda la build cargada; no restauramos la sesión anterior.
    if (editId || loading || restaurado) return
    const guardado = leerEstadoAvanzado()
    if (guardado) {
      const porId = new Map(pool.map((c) => [c.id, c]))
      const restaurada: Seleccion = {}
      for (const [slug, id] of Object.entries(guardado.ids)) {
        const comp = id ? porId.get(id) : undefined
        if (comp && esCategoria(slug)) restaurada[slug] = comp
      }
      if (Object.keys(restaurada).length > 0) setSeleccion(restaurada)
      setCategoria(guardado.categoria)
      setChipsActivos(guardado.chips)
      setBusqueda(guardado.busqueda)
      setSoloCompatibles(guardado.soloCompatibles)
    }
    setRestaurado(true)
  }, [editId, loading, restaurado, pool])

  // ── Carga de una build guardada para editarla ──────────────────
  useEffect(() => {
    if (!editId || edicionCargada || buildsLoading || loading) return

    if (!user) {
      navigate('/login', {
        state: { from: `/builder-avanzado?build=${editId}` },
        replace: true,
      })
      return
    }
    if (error) {
      showToast('No pudimos cargar el catálogo para editar la build')
      navigate('/perfil', { replace: true })
      return
    }

    const build = builds.find((b) => b.id === editId)
    if (!build) {
      showToast('No encontramos esa build')
      navigate('/perfil', { replace: true })
      return
    }

    let stale = false
    void (async () => {
      try {
        const filas = await componentsOf(editId)
        if (stale) return

        const slugPorTipo = new Map(types.map((t) => [t.id, t.slug]))
        const compPorId = new Map(pool.map((c) => [c.id, c]))
        const siguiente: Seleccion = {}
        let conservadas = 0
        const protegidos: string[] = []

        for (const fila of filas) {
          const slug = slugPorTipo.get(fila.component_type_id)
          const comp = compPorId.get(fila.component_id)
          if (slug && esCategoria(slug)) {
            if (comp) siguiente[slug] = comp
            else {
              conservadas += 1
              protegidos.push(fila.component_type_id)
            }
          } else {
            conservadas += 1
          }
        }

        setSeleccion(siguiente)
        setTituloBuild(build.title)
        setPiezasConservadas(conservadas)
        setTiposProtegidos(protegidos)
        setRestaurado(true)
        setEdicionCargada(true)
        setCargandoEdicion(false)
      } catch {
        if (stale) return
        showToast('No pudimos cargar la build')
        navigate('/perfil', { replace: true })
      }
    })()

    return () => {
      stale = true
    }
  }, [
    editId,
    edicionCargada,
    buildsLoading,
    loading,
    error,
    user,
    builds,
    types,
    pool,
    componentsOf,
    navigate,
    showToast,
  ])

  useEffect(() => {
    if (!restaurado || editId) return
    const ids: Partial<Record<CategoriaSlug, string>> = {}
    for (const slug of CATEGORIA_SLUGS) {
      const id = seleccion[slug]?.id
      if (id) ids[slug] = id
    }
    guardarEstadoAvanzado({
      ids,
      categoria,
      chips: chipsActivos,
      busqueda,
      soloCompatibles,
    })
  }, [restaurado, editId, seleccion, categoria, chipsActivos, busqueda, soloCompatibles])

  // ── Acciones ────────────────────────────────────────────────────
  const cambiarCategoria = useCallback((slug: CategoriaSlug) => {
    setCategoria(slug)
    setChipsActivos([])
    setBusqueda('')
    setMostrar(PAGINA)
    setVerTodas(false)
  }, [])

  const aplicarSeleccion = useCallback(
    (comp: ComponenteCompat) => {
      const siguienteSeleccion: Seleccion = { ...seleccion, [categoria]: comp }
      setSeleccion(siguienteSeleccion)
      setGuardada(null)
      if (autoAvance) {
        const proxima = siguienteCategoria(siguienteSeleccion)
        if (proxima && proxima !== categoria) cambiarCategoria(proxima)
      }
    },
    [seleccion, categoria, autoAvance, cambiarCategoria],
  )

  const elegirDesdeDrawer = useCallback(
    (comp: ComponenteCompat) => {
      aplicarSeleccion(comp)
      setDetalle(null)
    },
    [aplicarSeleccion],
  )

  const cerrarDetalle = useCallback(() => setDetalle(null), [])

  const cerrarForzar = useCallback(() => setForzar(null), [])

  // Accesibilidad: foco atrapado y Escape en los modales del Modo Avanzado.
  useFocoModal(detallesAbiertos, refDetalles, () => setDetallesAbiertos(false))
  useFocoModal(Boolean(forzar), refForzar, cerrarForzar)
  useFocoModal(Boolean(confirmacion), refConfirmacion, () => setConfirmacion(null))

  function abrirDetalle(comp: ComponenteCompat) {
    setDetalle(comp)
  }

  function confirmarForzar() {
    if (!forzar) return
    aplicarSeleccion(forzar)
    setForzar(null)
    showToast('Componente añadido forzando la compatibilidad')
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

  function nuevaBuild() {
    setSeleccion({})
    setGuardada(null)
    setPresupuestoAuto(null)
    setRelajaciones([])
    setCategoria('cpu')
    setChipsActivos([])
    setBusqueda('')
    setVerTodas(false)
    limpiarEstadoAvanzado()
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
    setVerTodas(false)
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
      setRpcFallo(false)
    } catch {
      // El panel mostrará la validación local en lugar de un falso "Compatible".
      setRpcRows(null)
      setRpcFallo(true)
    } finally {
      setValidando(false)
    }
    setDetallesAbiertos(true)
  }

  async function ejecutarGuardado(tituloConfirmado?: string) {
    if (!user) return
    setGuardando(true)
    setGuardarError(null)
    try {
      if (editId) {
        const titulo = (tituloConfirmado ?? tituloBuild).trim()
        if (!titulo) throw new Error('El título no puede quedar vacío')

        await updateBuild(editId, { title: titulo })

        const piezas = CATEGORIA_SLUGS.flatMap((slug) => {
          const comp = seleccion[slug]
          return comp
            ? [
                {
                  componentId: comp.id,
                  componentTypeId: comp.type_id,
                  priceSnapshot: comp.current_price ?? null,
                },
              ]
            : []
        })
        const tiposOcupados = new Set(piezas.map((p) => p.componentTypeId))
        const tiposGestionados = types
          .filter((t) => esCategoria(t.slug))
          .map((t) => t.id)
          // Una pieza que no está en el catálogo activo no se puede editar:
          // se conserva salvo que el usuario elija un reemplazo para su tipo.
          .filter((id) => !tiposProtegidos.includes(id) || tiposOcupados.has(id))

        await syncComponents(editId, piezas, tiposGestionados)

        const reemplazadas = tiposProtegidos.filter((id) => tiposOcupados.has(id)).length
        if (reemplazadas > 0) {
          setPiezasConservadas((prev) => Math.max(0, prev - reemplazadas))
          setTiposProtegidos((prev) =>
            prev.filter((id) => !tiposOcupados.has(id)),
          )
        }

        setTituloBuild(titulo)
        setGuardada({ id: editId, title: titulo })
        setModalTitulo(false)
        setConfirmacion(null)
        showToast('Build actualizada correctamente')

        try {
          await check(editId)
        } catch {
          showToast(
            'Build actualizada. No se pudieron registrar los resultados de compatibilidad.',
          )
        }
        return
      }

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
      setGuardada({ id: build.id, title: titulo })
      setConfirmacion(null)
      showToast('Build guardada correctamente')
      // El build ya existe: si falla el guardado de resultados no se reporta
      // como error de guardado (evita reintentos que creen duplicados).
      try {
        await check(build.id)
      } catch {
        showToast('Build guardada. No se pudieron registrar los resultados de compatibilidad.')
      }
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
      let rows: FilaCompat[]
      try {
        rows = (await preview(partes)) as FilaCompat[]
        setRpcFallo(false)
      } catch {
        // Sin RPC usamos el espejo local: preferimos un chequeo aproximado a
        // bloquear o dejar pasar el guardado sin revisar nada.
        rows = violacionesLocales.map((v) => ({
          severity: v.severity,
          message: v.message,
          rule_id: v.ruleId,
        }))
        setRpcFallo(true)
      }
      const errores = rows.filter((r) => r.severity === 'error')
      if (completo) setRpcRows(rows)
      if (errores.length > 0) {
        setGuardando(false)
        setConfirmacion(errores)
        return
      }
      if (editId) {
        // En edición el título se confirma antes de tocar la base.
        setGuardando(false)
        setModalTitulo(true)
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

  const violacionesForzar = useMemo(
    () =>
      forzar
        ? evaluarCandidato(categoria, forzar, seleccion).filter(
            (v) => v.severity === 'error',
          )
        : [],
    [forzar, categoria, seleccion],
  )

  if (editId && cargandoEdicion) {
    return (
      <div
        className="avanzado-page avanzado-skeleton-page"
        aria-busy="true"
        aria-label="Cargando la build guardada"
      >
        <div className="skeleton avanzado-skeleton-eyebrow" />
        <div className="skeleton avanzado-skeleton-titulo" />
        <div className="skeleton avanzado-skeleton-subtitulo" />
        <div className="avanzado-skeleton-layout">
          <div className="avanzado-skeleton-nav">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div className="skeleton avanzado-skeleton-nav-item" key={i} />
            ))}
          </div>
          <div className="avanzado-skeleton-main">
            <div className="skeleton avanzado-skeleton-panel" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div className="skeleton avanzado-skeleton-row" key={i} />
            ))}
          </div>
          <div className="skeleton avanzado-skeleton-resumen" />
        </div>
      </div>
    )
  }

  return (
    <div className="avanzado-page">
      <div className="avanzado-topbar">
        <div>
          <p className="avanzado-eyebrow">PC Builder</p>
          <h1>Selección de Componentes</h1>
          <p className="avanzado-subtitulo">
            Elige pieza por pieza con el catálogo filtrado por tu propia build.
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

      {editId && (
        <div className="avanzado-edicion">
          <span className="material-symbols-outlined" aria-hidden="true">
            edit_note
          </span>
          <div className="avanzado-edicion-texto">
            <strong>Editando build guardada</strong>
            {tituloBuild && <p className="avanzado-edicion-titulo">{tituloBuild}</p>}
            <p>Los cambios se guardarán sobre esta build, sin crear una nueva.</p>
            {piezasConservadas > 0 && (
              <p className="avanzado-edicion-aviso">
                {piezasConservadas === 1
                  ? '1 pieza no se edita aquí y se conservará.'
                  : `${piezasConservadas} piezas no se editan aquí y se conservarán.`}
              </p>
            )}
          </div>
          <Link to="/perfil" className="avanzado-btn avanzado-btn-ghost">
            Volver a mi perfil
          </Link>
        </div>
      )}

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
        <CategoriasNav
          categoria={categoria}
          seleccion={seleccion}
          estados={estados}
          onCambiar={cambiarCategoria}
        />

        {/* Tabla del catálogo */}
        <section className="avanzado-card" aria-label={metaCategoria(categoria).label}>
          <div className="avanzado-card-header">
            <div>
              <p className="avanzado-paso-actual">
                Paso {pasoActual} de {ORDEN_RECOMENDADO.length}
              </p>
              <h2>{metaCategoria(categoria).label}</h2>
              <p>{metaCategoria(categoria).descripcion}</p>
            </div>
            <span className="avanzado-contador">
              {filtrados.length} de {compsCategoria.length}
            </span>
          </div>

          {faltanPrereq.length > 0 && (
            <div className="avanzado-guia">
              <span className="material-symbols-outlined">lightbulb</span>
              <p>
                Para validar {metaCategoria(categoria).label.toLowerCase()} conviene elegir
                primero {listarNombres(faltanPrereq.map((s) => metaCategoria(s).labelCorto))}.
                Mientras tanto las opciones aparecen como pendientes.
              </p>
              <button type="button" onClick={() => cambiarCategoria(faltanPrereq[0])}>
                Ir a {metaCategoria(faltanPrereq[0]).labelCorto}
              </button>
            </div>
          )}

          {restricciones.length > 0 && (
            <div
              className={`avanzado-restricciones${
                verTodas || sinOpcionesCompatibles ? ' sin-aplicar' : ''
              }`}
            >
              <span className="avanzado-restricciones-label">
                <span className="material-symbols-outlined">lock</span>
                {sinOpcionesCompatibles
                  ? 'Sin coincidencias: mostrando todo'
                  : verTodas
                    ? 'Restricciones sin aplicar'
                    : 'Aplicadas por tu build'}
              </span>
              {restricciones.map((r) => (
                <span key={r.id} className="avanzado-restriccion" title={r.detalle}>
                  {r.etiqueta}
                </span>
              ))}
              {!sinOpcionesCompatibles && (
                <button
                  type="button"
                  className="avanzado-ver-todas"
                  onClick={() => setVerTodas((v) => !v)}
                >
                  {verTodas
                    ? 'Aplicar restricciones'
                    : bloqueadas > 0
                      ? `Ver todas (${bloqueadas} más)`
                      : 'Ver todas'}
                </button>
              )}
            </div>
          )}

          {sinOpcionesCompatibles && (
            <p className="avanzado-aviso-restriccion">
              <span className="material-symbols-outlined">warning</span>
              Ninguna opción del catálogo cumple{' '}
              {restricciones.map((r) => r.etiqueta).join(' · ')}. Mostramos todo para
              que puedas continuar; revisa el motivo en cada fila o cambia la pieza que
              impone la restricción.
            </p>
          )}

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

              <label className="avanzado-orden">
                <span className="material-symbols-outlined">sort</span>
                <select
                  value={orden}
                  onChange={(e) => {
                    setOrden(e.target.value as Orden)
                    setMostrar(PAGINA)
                  }}
                >
                  <option value="recomendados">Recomendados</option>
                  <option value="precio-asc">Precio ↑</option>
                  <option value="precio-desc">Precio ↓</option>
                </select>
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

              <label className="avanzado-toggle">
                <input
                  type="checkbox"
                  checked={autoAvance}
                  onChange={(e) => setAutoAvance(e.target.checked)}
                />
                Auto-avanzar
              </label>
            </div>

            {incompatiblesOcultas > 0 && (
              <p className="avanzado-ocultas">
                {incompatiblesOcultas} opción{incompatiblesOcultas > 1 ? 'es' : ''} incompatible
                {incompatiblesOcultas > 1 ? 's' : ''} oculta
                {incompatiblesOcultas > 1 ? 's' : ''}. Desmarca “Solo compatibles” para verlas.
              </p>
            )}
          </div>

          <div className="avanzado-tabla">
            <div className="avanzado-tabla-cabecera" role="row">
              <span>Componente</span>
              <span>Estado</span>
              <span>Precio</span>
              <span aria-hidden="true" />
            </div>

            {loading && (
              <div className="avanzado-skeleton-filas" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div className="avanzado-skeleton-fila" key={i}>
                    <div className="avanzado-skeleton-producto">
                      <div className="skeleton avanzado-skeleton-foto" />
                      <div className="avanzado-skeleton-texto">
                        <div className="skeleton avanzado-skeleton-nombre" />
                        <div className="skeleton avanzado-skeleton-marca" />
                      </div>
                    </div>
                    <div className="skeleton avanzado-skeleton-estado" />
                    <div className="skeleton avanzado-skeleton-precio" />
                    <div className="skeleton avanzado-skeleton-boton" />
                  </div>
                ))}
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
              visibles.map(({ comp, estado }) => {
                const elegido = seleccion[categoria]?.id === comp.id
                const incompatible = estado.tipo === 'incompatible'
                const incumple =
                  (verTodas || sinOpcionesCompatibles) && restricciones.length > 0
                    ? restricciones.filter((r) => !r.test(comp))
                    : []
                const motivo =
                  estado.detalle ??
                  (incumple.length > 0
                    ? `No cumple: ${incumple.map((r) => r.etiqueta).join(' · ')}`
                    : undefined)

                return (
                  <div
                    key={comp.id}
                    className={`avanzado-fila ${estado.tipo}${elegido ? ' elegida' : ''}${
                      incumple.length > 0 ? ' fuera-restriccion' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="avanzado-fila-principal"
                      onClick={() => abrirDetalle(comp)}
                      title={`Ver detalle de ${comp.name}`}
                    >
                      <ComponenteFoto
                        nombre={comp.name}
                        url={comp.image_url}
                        slug={categoria}
                        tamano="sm"
                      />
                      <span className="avanzado-fila-texto">
                        <span className="avanzado-fila-nombre">{comp.name}</span>
                        <span className="avanzado-fila-sub">
                          {subtitulo(comp, categoria)}
                        </span>
                        {motivo && estado.tipo !== 'compatible' && (
                          <span className={`avanzado-fila-motivo ${estado.tipo}`}>
                            {motivo}
                          </span>
                        )}
                      </span>
                    </button>

                    <span
                      className={`avanzado-badge ${estado.tipo}`}
                      title={estado.detalle}
                    >
                      <span className="material-symbols-outlined">
                        {iconoEstado[estado.tipo]}
                      </span>
                      {estado.etiqueta}
                    </span>

                    <span className="avanzado-fila-precio">{fmt(comp.current_price)}</span>

                    <div className="avanzado-fila-acciones">
                      <button
                        type="button"
                        className={`avanzado-add${elegido ? ' elegido' : ''}${
                          incompatible ? ' bloqueado' : ''
                        }`}
                        onClick={() => aplicarSeleccion(comp)}
                        disabled={elegido || incompatible}
                      >
                        <span className="material-symbols-outlined">
                          {elegido ? 'check' : incompatible ? 'block' : 'add'}
                        </span>
                        {elegido ? 'Añadido' : incompatible ? 'Incompatible' : 'Añadir'}
                      </button>

                      {incompatible && !elegido ? (
                        <button
                          type="button"
                          className="avanzado-forzar"
                          onClick={() => setForzar(comp)}
                        >
                          Forzar selección
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="avanzado-ver-detalle"
                          onClick={() => abrirDetalle(comp)}
                        >
                          <span className="material-symbols-outlined">info</span>
                          Ver detalle
                        </button>
                      )}
                    </div>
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

        <ResumenMontaje
          seleccion={seleccion}
          estados={estados}
          faltantes={faltantes}
          total={total}
          totalSeleccionados={totalSeleccionados}
          consumo={consumo}
          wattsSugeridos={wattsSugeridos}
          carga={carga}
          balance={balance}
          escenario={escenario}
          mejora={mejora}
          onEscenario={setEscenario}
          badge={badgeResumen}
          validando={validando}
          completo={completo}
          datosSinInformar={notasDatos.length}
          rpcFallo={rpcFallo}
          puedeGuardar={totalSeleccionados > 0}
          guardando={guardando}
          logueado={Boolean(user)}
          guardada={guardada}
          guardarError={guardarError}
          editando={Boolean(editId)}
          onVerDetalles={() => setDetallesAbiertos(true)}
          onQuitar={quitar}
          onIrCategoria={cambiarCategoria}
          onValidar={validarAhora}
          onGuardar={intentarGuardar}
          onNuevaBuild={nuevaBuild}
        />
      </div>

      {detalle && (
        <ComponenteDetalleDrawer
          componente={detalle}
          categoria={categoria}
          estado={estadoCandidato(categoria, detalle, seleccion)}
          violaciones={evaluarCandidato(categoria, detalle, seleccion)}
          elegido={seleccion[categoria]?.id === detalle.id}
          haySeleccion={Boolean(seleccion[categoria])}
          seleccion={seleccion}
          escenario={escenario}
          onCerrar={cerrarDetalle}
          onElegir={elegirDesdeDrawer}
          onForzar={(comp) => {
            setDetalle(null)
            setForzar(comp)
          }}
        />
      )}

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
          <div
            className="modal-card avanzado-modal-detalles"
            ref={refDetalles}
            tabIndex={-1}
          >
            <div className="modal-header">
              <div>
                <h3>Detalles de compatibilidad</h3>
                <p>
                  {!completo
                    ? 'Completa los componentes esenciales para una validación real.'
                    : validando
                      ? 'Validando contra el motor...'
                      : rpcFallo
                        ? 'Validación aproximada con el motor local (sin conexión con el servidor).'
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
              {incompatibilidades.length === 0 && advertencias.length === 0 && (
                <div className="avanzado-detalle ok">
                  <span className="material-symbols-outlined">verified</span>
                  <p>
                    {completo
                      ? 'Sin incompatibilidades ni advertencias detectadas.'
                      : 'Aún no hay datos suficientes para validar el montaje.'}
                  </p>
                </div>
              )}
              {incompatibilidades.map((fila, i) => (
                <div
                  key={`e-${fila.rule_id ?? 'libre'}-${i}`}
                  className="avanzado-detalle error"
                >
                  <span className="material-symbols-outlined">cancel</span>
                  <p>{mensajeLegible(fila.message)}</p>
                </div>
              ))}
              {advertencias.map((fila, i) => (
                <div
                  key={`w-${fila.rule_id ?? 'libre'}-${i}`}
                  className="avanzado-detalle warning"
                >
                  <span className="material-symbols-outlined">warning</span>
                  <p>{mensajeLegible(fila.message)}</p>
                </div>
              ))}
              {notasDatos.length > 0 && (
                <p className="avanzado-detalle-grupo">Notas del catálogo</p>
              )}
              {notasDatos.map((fila, i) => (
                <div
                  key={`d-${fila.rule_id ?? 'libre'}-${i}`}
                  className="avanzado-detalle dato"
                >
                  <span className="material-symbols-outlined">info</span>
                  <p>{mensajeLegible(fila.message)}</p>
                </div>
              ))}
              {notasDatos.length > 0 && (
                <p className="avanzado-detalle-pie">
                  No afectan la compatibilidad: el catálogo no informa esa medida, así
                  que el motor simplemente no puede comprobarla.
                </p>
              )}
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

      {forzar && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar selección incompatible"
          onClick={(e) => {
            if (e.target === e.currentTarget) cerrarForzar()
          }}
        >
          <div className="modal-card avanzado-modal-forzar" ref={refForzar} tabIndex={-1}>
            <div className="modal-header">
              <div>
                <h3>Este componente no es compatible</h3>
                <p>Puedes añadirlo igualmente, pero el resultado se marcará como error.</p>
              </div>
              <button
                type="button"
                className="modal-cerrar"
                onClick={cerrarForzar}
                aria-label="Cerrar"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="avanzado-detalles-lista">
              <div className="avanzado-detalle warning">
                <span className="material-symbols-outlined">info</span>
                <p>
                  Vas a forzar <strong>{forzar.name}</strong> en tu build.
                </p>
              </div>
              {violacionesForzar.map((v, i) => (
                <div
                  key={`${v.ruleId ?? 'libre'}-${i}`}
                  className="avanzado-detalle error"
                >
                  <span className="material-symbols-outlined">cancel</span>
                  <p>{v.message}</p>
                </div>
              ))}
            </div>
            <div className="avanzado-modal-footer">
              <button
                type="button"
                className="avanzado-btn avanzado-btn-ghost"
                onClick={cerrarForzar}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="avanzado-btn avanzado-btn-peligro"
                onClick={confirmarForzar}
              >
                <span className="material-symbols-outlined">warning</span>
                Forzar de todos modos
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
          <div
            className="modal-card avanzado-modal-confirmar"
            ref={refConfirmacion}
            tabIndex={-1}
          >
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
                onClick={() => {
                  if (editId) {
                    setConfirmacion(null)
                    setGuardando(false)
                    setModalTitulo(true)
                  } else {
                    void ejecutarGuardado()
                  }
                }}
                disabled={guardando}
              >
                <span className="material-symbols-outlined">warning</span>
                Guardar de todos modos
              </button>
            </div>
          </div>
        </div>
      )}
      {modalTitulo && (
        <ModalTituloBuild
          tituloInicial={tituloBuild}
          guardando={guardando}
          error={guardarError}
          onCerrar={() => {
            if (!guardando) setModalTitulo(false)
          }}
          onConfirmar={(titulo) => {
            void ejecutarGuardado(titulo)
          }}
        />
      )}
    </div>
  )
}
