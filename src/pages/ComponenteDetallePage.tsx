import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { TIPO_ICONOS } from '../builder-rapido/ComponenteRecomendado'
import { NivelBadge } from '../builder-rapido/NivelBadge'
import { TIPO_INFO } from '../builder-rapido/contenido'
import { clavesPorTipo, fichaTecnica } from '../lib/componente-specs'
import { fmtPrecio } from '../lib/formato'
import { IconoInterfaz } from '../components/IconoInterfaz'

interface ComponenteDetalle {
  id: string
  name: string
  brand: string | null
  image_url: string | null
  current_price: number | null
  performance_tier: number | null
  socket: string | null
  ram_type: string | null
  form_factor: string | null
  capacity_gb: number | null
  speed_mts: number | null
  gpu_len_mm: number | null
  max_gpu_len_mm: number | null
  max_cooler_height_mm: number | null
  cooler_height_mm: number | null
  psu_watts: number | null
  tdp_w: number | null
  interface: string | null
  memory_slots: number | null
  ram_modules: number | null
  cooler_sockets: string[] | null
  supported_form_factors: string[] | null
  specs: Record<string, unknown> | null
  component_types: { name: string; slug: string } | null
}

export function ComponenteDetallePage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [comp, setComp] = useState<ComponenteDetalle | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const flujoModoRapido = searchParams.get('flujo') === 'modo-rapido'
  const retorno = searchParams.get('volver') ?? state?.volver
  const destino = typeof retorno === 'string' && /^\/(?![/\\])/.test(retorno) ? retorno : null
  const etiquetaVolver = destino?.startsWith('/comparador')
    ? 'Volver al comparador'
    : destino?.startsWith('/montajes/')
      ? 'Volver al montaje'
      : destino?.startsWith('/guias/')
        ? 'Volver a la guía'
        : flujoModoRapido ? 'Volver al armado' : 'Volver'

  function volver() {
    if (destino) {
      navigate(destino, { state: state?.estado })
      return
    }
    const pasoRapido = flujoModoRapido ? sessionStorage.getItem('modo_rapido_ruta') : null
    if (pasoRapido) {
      navigate(pasoRapido)
    } else if (window.history.state?.idx > 0) {
      navigate(-1)
    } else {
      navigate('/builder')
    }
  }

  useEffect(() => {
    let stale = false
    setLoading(true)
    setError(null)
    void (async () => {
      try {
        const { data, error: err } = await supabase
          .from('components')
          .select('*, component_types ( name, slug )')
          .eq('id', id ?? '')
          .eq('is_active', true)
          .maybeSingle()
        if (err) throw err
        if (!stale) {
          setComp((data as unknown as ComponenteDetalle) ?? null)
          setLoading(false)
        }
      } catch (e) {
        if (!stale) {
          setError(e instanceof Error ? e.message : String(e))
          setLoading(false)
        }
      }
    })()
    return () => {
      stale = true
    }
  }, [id])

  const claves = useMemo(
    () =>
      comp
        ? clavesPorTipo({ ...comp, tipoSlug: comp.component_types?.slug ?? '' })
        : [],
    [comp],
  )
  const ficha = useMemo(
    () =>
      comp
        ? fichaTecnica({ ...comp, tipoSlug: comp.component_types?.slug ?? '' })
        : [],
    [comp],
  )

  if (loading) {
    return (
      <div
        className="detalle-componente detalle-skeleton"
        aria-busy="true"
        aria-label="Cargando componente"
      >
        <div className="detalle-volver">
          <div className="skeleton detalle-skeleton-volver" />
        </div>
        <div className="detalle-grid">
          <div className="skeleton detalle-skeleton-imagen" />
          <div className="detalle-skeleton-info">
            <div className="skeleton detalle-skeleton-categoria" />
            <div className="skeleton detalle-skeleton-titulo" />
            <div className="skeleton detalle-skeleton-precio" />
            <div className="detalle-skeleton-claves">
              {[0, 1, 2, 3].map((i) => (
                <div className="skeleton detalle-skeleton-clave" key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !comp) {
    return (
      <div className="detalle-empty" role="alert">
        <span className="material-symbols-outlined">error</span>
        <p>{error ? 'No pudimos cargar el componente.' : 'Componente no encontrado.'}</p>
        {destino || flujoModoRapido ? (
          <button type="button" className="btn btn-primary" onClick={volver}>{etiquetaVolver}</button>
        ) : (
          <Link to="/builder" className="btn btn-primary">Ir al armador</Link>
        )}
      </div>
    )
  }

  const tipoNombre = comp.component_types?.name ?? 'Componente'
  const tipoSlug = comp.component_types?.slug ?? 'cpu'

  const anadirABuild = () => {
    sessionStorage.setItem('modo_rapido_override', JSON.stringify({ slug: tipoSlug, id: comp.id }))
    navigate('/builder-rapido/finalizar')
  }

  return (
    <div className="detalle-componente">
      <div className="detalle-volver">
        <button type="button" className="btn btn-ghost" onClick={volver}>
          <IconoInterfaz nombre="arrow_back" />
          {etiquetaVolver}
        </button>
      </div>

      <div className="detalle-grid">
        {/* Hero: imagen del componente (diseño Stitch, col 7/12) */}
        <div className="detalle-hero">
          <div className="detalle-hero-imagen">
            {comp.image_url ? (
              <img src={comp.image_url} alt={comp.name} loading="lazy" />
            ) : (
              <div className="detalle-hero-fallback" aria-hidden="true">
                <span className="material-symbols-outlined">{TIPO_ICONOS[tipoSlug] ?? 'computer'}</span>
              </div>
            )}
            <span className="detalle-hero-badge">{tipoNombre}</span>
          </div>
        </div>

        {/* Col derecha (5/12): datos + acciones */}
        <div className="detalle-info">
          <div>
            <p className="detalle-categoria">{comp.brand ?? tipoNombre}</p>
            <h1 className="detalle-titulo">{comp.name}</h1>
            {TIPO_INFO[tipoSlug] && (
              <p className="detalle-explicacion">{TIPO_INFO[tipoSlug].explicacion}</p>
            )}
            <div className="detalle-precio-fila">
              <span className="detalle-precio">
                {comp.current_price != null ? fmtPrecio(comp.current_price) : '—'}
              </span>
              <NivelBadge tier={comp.performance_tier} className="detalle-tier" />
            </div>
          </div>

          {claves.length > 0 && (
            <div className="detalle-claves">
              <h3>Especificaciones clave</h3>
              {claves.map((p) => (
                <div key={p.etiqueta} className="detalle-clave">
                  <span className="detalle-clave-etiqueta">{p.etiqueta}</span>
                  <span className="detalle-clave-valor">{p.valor}</span>
                </div>
              ))}
            </div>
          )}

          {flujoModoRapido && (
            <div className="detalle-acciones">
              <button type="button" className="btn btn-primary detalle-btn-principal" onClick={anadirABuild}>
                <span className="material-symbols-outlined">shopping_cart</span>
                Agregar a mi configuración
              </button>
              <p className="detalle-acciones-nota">
                Aplica el cambio en tu recomendación del Modo Rápido y revisa la compatibilidad al volver.
              </p>
            </div>
          )}
        </div>
      </div>

      {ficha.length > 0 && (
        <div className="detalle-ficha">
          <h3>Ficha técnica</h3>
          <div className="detalle-ficha-grid">
            {ficha.map((p) => (
              <div key={p.etiqueta} className="detalle-ficha-item">
                <span className="detalle-ficha-etiqueta">{p.etiqueta}</span>
                <span className="detalle-ficha-valor">{p.valor}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
