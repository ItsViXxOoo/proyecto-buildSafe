import { BIBLIOTECA } from '../lib/biblioteca'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useGuiasFeed } from '../hooks/usePublicaciones'
import { GuiaCard } from '../components/GuiaCard'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { AyudaContextual } from '../components/AyudaContextual'

export function GuiasPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const soloEquipo = searchParams.get('autor') === 'equipo'
  const { guias, categorias, loading, error, refresh } = useGuiasFeed({ soloEquipo })
  const categoriaSlug = searchParams.get('categoria') ?? ''

  const categoriaActiva = categorias.find((c) => c.slug === categoriaSlug) ?? null

  const visibles = useMemo(
    () =>
      categoriaSlug
        ? guias.filter((g) => g.publicacion.category_id === categoriaActiva?.id)
        : guias,
    [categoriaActiva?.id, categoriaSlug, guias],
  )

  function elegirCategoria(slug: string) {
    const siguiente = new URLSearchParams(searchParams)
    if (slug) siguiente.set('categoria', slug)
    else siguiente.delete('categoria')
    setSearchParams(siguiente)
  }

  return (
    <div className="social-page guias-page">
      <div className="container social-container">
        <CabeceraPagina
          icono={soloEquipo ? 'verified' : 'menu_book'}
          titulo={soloEquipo ? 'Equipo BuildSafe' : 'Guías para armar tu PC'}
          descripcion={soloEquipo
            ? 'Guías del equipo sobre compatibilidad, rendimiento y elección de componentes.'
            : 'Encuentra guías sobre compatibilidad, rendimiento y elección de piezas. Puedes leerlas sin una cuenta.'}
          acciones={soloEquipo ? (
            <Link to="/guias" className="btn btn-ghost">Ver todas las guías</Link>
          ) : (
            <>
              <Link
                to={user ? '/guias/editor' : '/login'}
                state={user ? undefined : { from: '/guias/editor' }}
                className="btn btn-primary"
              >
                {user ? 'Crear guía' : 'Publicar una guía'}
              </Link>
              {user && (
                <Link to={BIBLIOTECA.guias} className="btn btn-ghost">
                  <IconoInterfaz nombre="menu_book" /> Mis guías
                </Link>
              )}
            </>
          )}
        />

        {!soloEquipo && (
          <AyudaContextual titulo="¿Por dónde empiezo?">
            <p>En «Montaje» encuentras guías para elegir piezas y armar una PC. En «Optimización» hay consejos para mejorar cómo funciona. En «Análisis» puedes leer comparaciones antes de comprar.</p>
            <Link to="/ayuda">Consultar el glosario</Link>
          </AyudaContextual>
        )}

        <div className="guias-filtros" role="group" aria-label="Filtrar guías por categoría">
          <button
            type="button"
            className={`guia-filtro${!categoriaSlug ? ' activo' : ''}`}
            aria-pressed={!categoriaSlug}
            onClick={() => elegirCategoria('')}
          >
            Todas
          </button>
          {categorias.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`guia-filtro${categoriaSlug === cat.slug ? ' activo' : ''}`}
              aria-pressed={categoriaSlug === cat.slug}
              onClick={() => elegirCategoria(cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {error ? (
          <div className="social-vacio social-vacio-error" role="alert">
            <span className="material-symbols-outlined" aria-hidden="true">
              error
            </span>
            <h2>No pudimos cargar las guías</h2>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={refresh}>
              Reintentar
            </button>
          </div>
        ) : loading ? (
          <div className="guias-grid" aria-busy="true" aria-label="Cargando guías">
            {[0, 1, 2].map((i) => (
              <div key={i} className="guia-card guia-skeleton">
                <div className="skeleton guia-skeleton-portada" />
                <div className="guia-card-body">
                  <div className="skeleton montaje-skeleton-linea" />
                  <div className="skeleton montaje-skeleton-linea corta" />
                  <div className="skeleton montaje-skeleton-linea" />
                </div>
              </div>
            ))}
          </div>
        ) : visibles.length === 0 ? (
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              menu_book
            </span>
            <h2>
              {categoriaSlug
                ? 'No hay guías publicadas en esta categoría'
                : 'Todavía no hay guías publicadas'}
            </h2>
            <p>
              {categoriaSlug
                ? 'Prueba con otra categoría o mira todas las guías disponibles.'
                : soloEquipo ? 'Puedes explorar las guías de la comunidad.' : 'La primera guía de la comunidad puede ser tuya.'}
            </p>
            <div className="social-vacio-acciones">
              {categoriaSlug && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => elegirCategoria('')}
                >
                  Ver todas
                </button>
              )}
              {!categoriaSlug && user && !soloEquipo && (
                <Link to="/guias/editor" className="btn btn-primary">
                  Crear guía
                </Link>
              )}
            </div>
          </div>
        ) : (
          <>
            <p className="social-conteo">
              {visibles.length} {visibles.length === 1 ? 'publicación' : 'publicaciones'}
              {categoriaActiva ? ` · ${categoriaActiva.name}` : ''}
            </p>
            <div className="guias-grid">
              {visibles.map((item) => (
                <GuiaCard key={item.publicacion.id} item={item} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
