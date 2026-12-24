import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { useRol } from '../hooks/useRol'
import { useGuiasFeed, type GuiaFeedItem } from '../hooks/usePublicaciones'
import { GuiaCard } from '../components/GuiaCard'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { mensajeErrorPublicacion } from '../lib/publicaciones'

export function GuiasMiasPage() {
  const { user, loading: authLoading, showToast } = useAuth()
  const { esModerador } = useRol()
  const [verTodas, setVerTodas] = useState(false)
  const modoTodas = esModerador && verTodas
  const {
    guias,
    loading: guiasLoading,
    error,
    refresh,
  } = useGuiasFeed({ mias: !modoTodas, todas: modoTodas })

  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)
  const [porEliminar, setPorEliminar] = useState<GuiaFeedItem | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)

  if (authLoading) {
    return (
      <div className="social-page">
        <div className="container social-container" aria-busy="true">
          <div className="skeleton publico-hero-skeleton" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <Navigate to="/login" state={{ from: '/guias/mias' }} replace />
    )
  }

  async function cambiarPublicacion(item: GuiaFeedItem) {
    const { id, is_published } = item.publicacion
    setErrorAccion(null)
    setOcupadoId(id)
    try {
      const { error: err } = await supabase
        .from('publications')
        .update({ is_published: !is_published })
        .eq('id', id)
      if (err) throw err
      await refresh()
      showToast(is_published ? 'Guía despublicada' : 'Guía publicada')
    } catch (e) {
      setErrorAccion(mensajeErrorPublicacion(e))
    } finally {
      setOcupadoId(null)
    }
  }

  async function confirmarEliminar() {
    if (!porEliminar) return
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const { error: err } = await supabase
        .from('publications')
        .delete()
        .eq('id', porEliminar.publicacion.id)
      if (err) throw err
      setPorEliminar(null)
      await refresh()
      showToast('Guía eliminada')
    } catch (e) {
      setErrorEliminar(mensajeErrorPublicacion(e))
    } finally {
      setEliminando(false)
    }
  }

  return (
    <div className="social-page guias-page">
      <div className="container social-container">
        <header className="social-hero social-hero-compacto">
          <div className="social-hero-copy">
            <span className="social-eyebrow">
              <span className="material-symbols-outlined" aria-hidden="true">
                library_books
              </span>
              Contenido propio
            </span>
            <h1>Mis guías</h1>
            <p>
              Escribí guías y análisis con bloques estructurados. Podés guardar
              borradores privados y publicarlos cuando estén listos.
            </p>
            <div className="social-hero-acciones">
              <Link to="/guias/editor" className="btn btn-primary">
                <span className="material-symbols-outlined" aria-hidden="true">
                  edit_note
                </span>
                Nueva guía
              </Link>
              <Link to="/guias" className="btn btn-ghost">
                <span className="material-symbols-outlined" aria-hidden="true">
                  explore
                </span>
                Ver guías públicas
              </Link>
            </div>
          </div>
        </header>

        {esModerador && (
          <div className="social-toolbar">
            <div className="social-tabs" role="tablist" aria-label="Vista de guías">
              <button
                type="button"
                role="tab"
                aria-selected={!modoTodas}
                className={`social-tab${!modoTodas ? ' activo' : ''}`}
                onClick={() => setVerTodas(false)}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  person
                </span>
                Mis guías
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modoTodas}
                className={`social-tab${modoTodas ? ' activo' : ''}`}
                onClick={() => setVerTodas(true)}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  shield
                </span>
                Moderación
              </button>
            </div>
          </div>
        )}

        {modoTodas && (
          <p className="social-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              shield
            </span>
            Como moderador podés ver y gestionar guías de otras personas,
            incluidos sus borradores.
          </p>
        )}

        {errorAccion && (
          <div className="form-error social-alerta" role="alert">
            {errorAccion}
          </div>
        )}

        {error ? (
          <div className="social-vacio social-vacio-error" role="alert">
            <span className="material-symbols-outlined" aria-hidden="true">
              error
            </span>
            <h2>No pudimos cargar tus guías</h2>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={refresh}>
              Reintentar
            </button>
          </div>
        ) : guiasLoading ? (
          <div className="guias-grid" aria-busy="true" aria-label="Cargando guías">
            {[0, 1, 2].map((i) => (
              <div key={i} className="guia-card guia-skeleton">
                <div className="skeleton guia-skeleton-portada" />
                <div className="guia-card-body">
                  <div className="skeleton montaje-skeleton-linea" />
                  <div className="skeleton montaje-skeleton-linea corta" />
                </div>
              </div>
            ))}
          </div>
        ) : guias.length === 0 ? (
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              edit_note
            </span>
            <h2>
              {modoTodas
                ? 'No hay guías para moderar'
                : 'Todavía no escribiste ninguna guía'}
            </h2>
            <p>
              {modoTodas
                ? 'Cuando alguien cree una guía, va a aparecer en esta vista.'
                : 'Podés empezar con un borrador y publicarlo cuando lo tengas listo.'}
            </p>
            {!modoTodas && (
              <Link to="/guias/editor" className="btn btn-primary">
                Crear mi primera guía
              </Link>
            )}
          </div>
        ) : (
          <>
            <p className="social-conteo">
              {guias.length} {guias.length === 1 ? 'guía' : 'guías'} ·{' '}
              {guias.filter((g) => g.publicacion.is_published).length}{' '}
              {guias.filter((g) => g.publicacion.is_published).length === 1
                ? 'publicada'
                : 'publicadas'}
            </p>
            <div className="guias-grid">
              {guias.map((item) => {
                const pub = item.publicacion
                const ocupado = ocupadoId === pub.id
                return (
                  <GuiaCard
                    key={pub.id}
                    item={item}
                    mostrarEstado
                    acciones={
                      <>
                        <Link
                          to={`/guias/editor/${pub.id}`}
                          className="btn btn-ghost btn-sm"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            edit
                          </span>
                          Editar
                        </Link>
                        <Link
                          to={`/guias/${pub.slug}`}
                          className="btn btn-ghost btn-sm"
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            visibility
                          </span>
                          Ver
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void cambiarPublicacion(item)}
                          disabled={ocupado}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            {pub.is_published ? 'visibility_off' : 'public'}
                          </span>
                          {pub.is_published ? 'Despublicar' : 'Publicar'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm guia-btn-peligro"
                          onClick={() => {
                            setErrorEliminar(null)
                            setPorEliminar(item)
                          }}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            delete
                          </span>
                          Eliminar
                        </button>
                      </>
                    }
                  />
                )
              })}
            </div>
          </>
        )}
      </div>

      {porEliminar && (
        <ConfirmDialog
          titulo="Eliminar guía"
          descripcion={
            <>
              ¿Seguro que querés eliminar{' '}
              <strong>«{porEliminar.publicacion.title}»</strong>? También se
              borrarán sus comentarios. Esta acción no se puede deshacer.
            </>
          }
          confirmarLabel="Eliminar"
          peligro
          ocupado={eliminando}
          error={errorEliminar}
          onConfirmar={() => void confirmarEliminar()}
          onCancelar={() => setPorEliminar(null)}
        />
      )}
    </div>
  )
}
