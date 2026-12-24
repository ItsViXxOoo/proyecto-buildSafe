import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useMontajesFeed } from '../hooks/useMontajes'
import { MontajeCard } from '../components/MontajeCard'
import {
  PROPOSITOS,
  mensajeErrorSocial,
  type Proposito,
} from '../lib/social'
import type { MontajeResumen } from '../lib/montajes'

type Tab = 'explorar' | 'guardados'
type Orden = 'recientes' | 'populares' | 'valorados'

const FILTRO_PROPOSITO: { value: 'todos' | Proposito; label: string }[] = [
  { value: 'todos', label: 'Todos los propósitos' },
  ...PROPOSITOS.map((p) => ({ value: p.value, label: p.label })),
]

const ORDENES: { value: Orden; label: string }[] = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'populares', label: 'Más gustados' },
  { value: 'valorados', label: 'Mejor valorados' },
]

function fechaDe(montaje: MontajeResumen): number {
  const iso = montaje.build.published_at ?? montaje.build.created_at
  return new Date(iso).getTime()
}

export function MontajesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: Tab = searchParams.get('tab') === 'guardados' ? 'guardados' : 'explorar'

  const [proposito, setProposito] = useState<'todos' | Proposito>('todos')
  const [orden, setOrden] = useState<Orden>('recientes')
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)

  const {
    montajes,
    loading,
    error,
    likes,
    saves,
    refresh,
    toggleLike,
    toggleSave,
  } = useMontajesFeed(undefined, {
    soloGuardados: tab === 'guardados',
    activo: tab === 'explorar' || Boolean(user),
  })

  function cambiarTab(siguiente: Tab) {
    setErrorAccion(null)
    setSearchParams(siguiente === 'guardados' ? { tab: 'guardados' } : {})
  }

  function pedirSesion() {
    navigate('/login', {
      state: { from: `${location.pathname}${location.search}` },
    })
  }

  const visibles = useMemo(() => {
    const filtrados = montajes.filter(
      (m) => proposito === 'todos' || m.build.purpose === proposito,
    )
    return [...filtrados].sort((a, b) => {
      if (orden === 'populares') {
        return (
          b.stats.like_count - a.stats.like_count ||
          b.stats.comment_count - a.stats.comment_count ||
          fechaDe(b) - fechaDe(a)
        )
      }
      if (orden === 'valorados') {
        return (
          b.stats.rating_avg - a.stats.rating_avg ||
          b.stats.rating_count - a.stats.rating_count ||
          fechaDe(b) - fechaDe(a)
        )
      }
      return fechaDe(b) - fechaDe(a)
    })
  }, [montajes, orden, proposito])

  async function accion(
    montaje: MontajeResumen,
    tipo: 'like' | 'save',
  ) {
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    setOcupadoId(montaje.build.id)
    try {
      if (tipo === 'like') await toggleLike(montaje)
      else await toggleSave(montaje)
    } catch (e) {
      setErrorAccion(mensajeErrorSocial(e))
    } finally {
      setOcupadoId(null)
    }
  }

  return (
    <div className="social-page">
      <div className="container social-container">
        <header className="social-hero">
          <div className="social-hero-copy">
            <span className="social-eyebrow">
              <span className="material-symbols-outlined" aria-hidden="true">
                groups
              </span>
              Comunidad
            </span>
            <h1>Montajes de la comunidad</h1>
            <p>
              Descubrí builds reales armadas con el catálogo de BuildSafe. Mirá
              las piezas, el precio total y los comentarios; guardá tus
              favoritos y seguí a los autores que te inspiran.
            </p>
            <div className="social-hero-acciones">
              <Link to="/builder-avanzado" className="btn btn-primary">
                <span className="material-symbols-outlined" aria-hidden="true">
                  add_circle
                </span>
                Armar mi PC
              </Link>
              <Link to="/guias" className="btn btn-ghost">
                <span className="material-symbols-outlined" aria-hidden="true">
                  menu_book
                </span>
                Leer guías
              </Link>
            </div>
          </div>
          <aside className="social-hero-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              lightbulb
            </span>
            <div>
              <strong>¿Querés publicar tu build?</strong>
              <p>
                Guardala desde el Modo Avanzado y publicala desde tu perfil.
                Vas a poder elegir su propósito y una portada opcional.
              </p>
            </div>
          </aside>
        </header>

        <div className="social-toolbar">
          <div className="social-tabs" role="tablist" aria-label="Vistas de montajes">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'explorar'}
              className={`social-tab${tab === 'explorar' ? ' activo' : ''}`}
              onClick={() => cambiarTab('explorar')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                explore
              </span>
              Explorar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'guardados'}
              className={`social-tab${tab === 'guardados' ? ' activo' : ''}`}
              onClick={() => cambiarTab('guardados')}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                bookmark
              </span>
              Guardados
            </button>
          </div>

          {tab === 'explorar' && (
            <div className="social-filtros">
              <label className="social-select">
                <span className="material-symbols-outlined" aria-hidden="true">
                  filter_list
                </span>
                <select
                  aria-label="Filtrar por propósito"
                  value={proposito}
                  onChange={(e) =>
                    setProposito(e.target.value as 'todos' | Proposito)
                  }
                >
                  {FILTRO_PROPOSITO.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="social-select">
                <span className="material-symbols-outlined" aria-hidden="true">
                  sort
                </span>
                <select
                  aria-label="Ordenar montajes"
                  value={orden}
                  onChange={(e) => setOrden(e.target.value as Orden)}
                >
                  {ORDENES.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        {tab === 'guardados' && user && (
          <p className="social-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              lock
            </span>
            Tus guardados son marcadores privados: no copian la build ni avisan
            al autor.
          </p>
        )}

        {errorAccion && (
          <div className="form-error social-alerta" role="alert">
            {errorAccion}
          </div>
        )}

        {tab === 'guardados' && !user ? (
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              bookmark
            </span>
            <h2>Iniciá sesión para ver tus guardados</h2>
            <p>
              Los montajes guardados quedan asociados a tu cuenta y son
              privados.
            </p>
            <div className="social-vacio-acciones">
              <button type="button" className="btn btn-primary" onClick={pedirSesion}>
                Iniciar sesión
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => cambiarTab('explorar')}
              >
                Explorar montajes
              </button>
            </div>
          </div>
        ) : error ? (
          <div className="social-vacio social-vacio-error" role="alert">
            <span className="material-symbols-outlined" aria-hidden="true">
              error
            </span>
            <h2>No pudimos cargar los montajes</h2>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={refresh}>
              Reintentar
            </button>
          </div>
        ) : loading ? (
          <div className="montajes-grid" aria-busy="true" aria-label="Cargando montajes">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="montaje-card montaje-skeleton">
                <div className="skeleton montaje-skeleton-portada" />
                <div className="montaje-cuerpo">
                  <div className="skeleton montaje-skeleton-linea" />
                  <div className="skeleton montaje-skeleton-linea corta" />
                  <div className="skeleton montaje-skeleton-linea" />
                </div>
              </div>
            ))}
          </div>
        ) : montajes.length === 0 ? (
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              {tab === 'guardados' ? 'bookmark_border' : 'desktop_windows'}
            </span>
            <h2>
              {tab === 'guardados'
                ? 'Todavía no guardaste ningún montaje'
                : 'Todavía no hay montajes públicos'}
            </h2>
            <p>
              {tab === 'guardados'
                ? 'En «Explorar» podés guardar montajes que te sirvan de referencia; van a quedar acá.'
                : 'Cuando alguien publique una build desde su perfil, va a aparecer en este espacio.'}
            </p>
            <div className="social-vacio-acciones">
              {tab === 'guardados' ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => cambiarTab('explorar')}
                >
                  Explorar montajes
                </button>
              ) : (
                <>
                  <Link to="/builder-avanzado" className="btn btn-primary">
                    Armar mi PC
                  </Link>
                  <Link to="/perfil" className="btn btn-ghost">
                    Ir a mi perfil
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : visibles.length === 0 ? (
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              filter_alt_off
            </span>
            <h2>No hay montajes con ese filtro</h2>
            <p>Probá con otro propósito u orden para ver más resultados.</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setProposito('todos')
                setOrden('recientes')
              }}
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <>
            <p className="social-conteo">
              {visibles.length}{' '}
              {visibles.length === 1 ? 'montaje' : 'montajes'}
              {sufijoProposito(proposito)}
            </p>
            <div className="montajes-grid">
              {visibles.map((montaje) => (
                <MontajeCard
                  key={montaje.build.id}
                  montaje={montaje}
                  liked={likes.has(montaje.build.id)}
                  saved={saves.has(montaje.build.id)}
                  ocupado={ocupadoId === montaje.build.id}
                  onLike={() => void accion(montaje, 'like')}
                  onSave={() => void accion(montaje, 'save')}
                  onRequiereSesion={pedirSesion}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function sufijoProposito(proposito: 'todos' | Proposito): string {
  if (proposito === 'todos') return ''
  const label = PROPOSITOS.find((p) => p.value === proposito)?.label
  return label ? ` · ${label}` : ''
}
