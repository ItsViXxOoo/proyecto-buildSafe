import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useGuiasFeed } from '../hooks/usePublicaciones'
import { GuiaCard } from '../components/GuiaCard'

export function GuiasPage() {
  const { user } = useAuth()
  const { guias, categorias, loading, error, refresh } = useGuiasFeed()
  const [searchParams, setSearchParams] = useSearchParams()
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
    if (slug) setSearchParams({ categoria: slug })
    else setSearchParams({})
  }

  return (
    <div className="social-page guias-page">
      <div className="container social-container">
        <header className="social-hero">
          <div className="social-hero-copy">
            <span className="social-eyebrow">
              <span className="material-symbols-outlined" aria-hidden="true">
                menu_book
              </span>
              Recursos
            </span>
            <h1>Guías y análisis para armar tu PC</h1>
            <p>
              Explicaciones claras sobre compatibilidad, rendimiento y elección
              de piezas. Las guías del Equipo BuildSafe y de la comunidad se
              leen sin cuenta; para publicar solo necesitás iniciar sesión.
            </p>
            <div className="social-hero-acciones">
              {user ? (
                <>
                  <Link to="/guias/editor" className="btn btn-primary">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      edit_note
                    </span>
                    Crear guía
                  </Link>
                  <Link to="/guias/mias" className="btn btn-ghost">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      library_books
                    </span>
                    Mis guías
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    state={{ from: '/guias/mias' }}
                    className="btn btn-primary"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      edit_note
                    </span>
                    Publicar una guía
                  </Link>
                  <Link to="/montajes" className="btn btn-ghost">
                    Ver montajes
                  </Link>
                </>
              )}
            </div>
          </div>
          <aside className="social-hero-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              verified
            </span>
            <div>
              <strong>Contenido sin HTML crudo</strong>
              <p>
                Las guías se construyen con bloques estructurados (texto,
                imágenes, listas y componentes del catálogo) para que se lean
                seguras en cualquier pantalla.
              </p>
            </div>
          </aside>
        </header>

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
                ? 'Probá con otra categoría o mirá todas las guías disponibles.'
                : 'La primera guía de la comunidad puede ser tuya.'}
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
              {!categoriaSlug && user && (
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
