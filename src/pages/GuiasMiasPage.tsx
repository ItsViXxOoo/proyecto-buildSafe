import { Aviso } from '../components/Aviso'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { BIBLIOTECA } from '../lib/biblioteca'
import { AyudaContextual } from '../components/AyudaContextual'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { useRol } from '../hooks/useRol'
import { useGuiasFeed, type GuiaFeedItem } from '../hooks/usePublicaciones'
import { GuiaCard } from '../components/GuiaCard'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { mensajeErrorPublicacion } from '../lib/publicaciones'

export function GuiasMiasPage() {
  const { showToast } = useAuth()
  const { esModerador } = useRol()
  const [params, setParams] = useSearchParams()
  const modoTodas = esModerador && params.get('vista') === 'moderacion'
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
    <>
      <CabeceraPagina
        icono="menu_book"
        titulo="Mis guías"
        descripcion="Escribí y organizá tus guías con texto, imágenes y fichas de componentes."
        acciones={(
          <>
            <Link to="/guias/editor" className="btn btn-primary">
              <span className="material-symbols-outlined" aria-hidden="true">edit_note</span>
              Nueva guía
            </Link>
            <Link to="/guias" className="btn btn-ghost">Ver guías públicas</Link>
          </>
        )}
      />
      <AyudaContextual titulo="¿Quién puede ver mis guías?">
        <p>Los borradores son visibles para vos y el equipo de moderación. Al publicar una guía, cualquier persona puede leerla desde Guías públicas.</p>
      </AyudaContextual>
      {esModerador && (
        <div className="social-toolbar">
          <div className="social-tabs" role="group" aria-label="Vista de guías">
            <button
              type="button"
              aria-pressed={!modoTodas}
              className={`social-tab${!modoTodas ? ' activo' : ''}`}
              onClick={() => setParams({})}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                person
              </span>
              Guías propias
            </button>
            <button
              type="button"
              aria-pressed={modoTodas}
              className={`social-tab${modoTodas ? ' activo' : ''}`}
              onClick={() => setParams({ vista: 'moderacion' })}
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
        <Aviso tipo="error" className="social-alerta">
          {errorAccion}
        </Aviso>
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
                  desdeMisGuias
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
                        state={{ origen: BIBLIOTECA.guias }}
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
    </>
  )
}
