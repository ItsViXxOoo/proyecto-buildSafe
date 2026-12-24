import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { useRol } from '../hooks/useRol'
import { useGuia } from '../hooks/usePublicaciones'
import { Avatar } from '../components/Avatar'
import { GuiaBloques } from '../components/GuiaBloques'
import { Comentarios } from '../components/Comentarios'
import { ConfirmDialog } from '../components/ConfirmDialog'
import {
  ETIQUETA_KIND,
  fechaCorta,
  fechaRelativaSocial,
  mensajeErrorPublicacion,
  minutosLectura,
  normalizarBloques,
} from '../lib/publicaciones'
import { nombreUsuario, nombreVisible } from '../lib/social'

export function GuiaDetallePage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user, showToast } = useAuth()
  const { esModerador } = useRol()
  const { guia, loading, error, refresh, actualizarComentarios } = useGuia(slug)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [porEliminar, setPorEliminar] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)

  if (loading) {
    return (
      <div className="social-page guia-detalle-page">
        <div className="container guia-detalle-container" aria-busy="true">
          <div className="skeleton detalle-skeleton-barra" />
          <div className="detalle-card">
            <div className="skeleton detalle-skeleton-linea corta" />
            <div className="skeleton detalle-skeleton-titulo" />
            <div className="skeleton detalle-skeleton-linea" />
            <div className="skeleton detalle-skeleton-linea ancha" />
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
            <h1>No pudimos cargar la guía</h1>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={refresh}>
              Reintentar
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!guia) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              search_off
            </span>
            <h1>Guía no encontrada</h1>
            <p>
              Puede que el enlace sea incorrecto o que la guía todavía sea un
              borrador privado.
            </p>
            <Link to="/guias" className="btn btn-primary">
              Ver guías públicas
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const { publicacion: pub, autor, categoria, comentarios } = guia
  const puedeEditar =
    Boolean(user) && (user?.id === pub.author_id || esModerador)
  const bloques = normalizarBloques(pub.content)
  const minutos = minutosLectura(bloques)
  const fecha = pub.published_at ?? pub.created_at
  const autorNombre = autor ? nombreVisible(autor) : 'Equipo BuildSafe'
  const tipoLabel = ETIQUETA_KIND[pub.kind] ?? 'Guía'

  async function cambiarPublicacion() {
    setErrorAccion(null)
    setOcupado(true)
    try {
      const { error: err } = await supabase
        .from('publications')
        .update({ is_published: !pub.is_published })
        .eq('id', pub.id)
      if (err) throw err
      await refresh()
      showToast(pub.is_published ? 'Guía despublicada' : 'Guía publicada')
    } catch (e) {
      setErrorAccion(mensajeErrorPublicacion(e))
    } finally {
      setOcupado(false)
    }
  }

  async function confirmarEliminar() {
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const { error: err } = await supabase
        .from('publications')
        .delete()
        .eq('id', pub.id)
      if (err) throw err
      setPorEliminar(false)
      showToast('Guía eliminada')
      navigate('/guias/mias')
    } catch (e) {
      setErrorEliminar(mensajeErrorPublicacion(e))
    } finally {
      setEliminando(false)
    }
  }

  return (
    <div className="social-page guia-detalle-page">
      <div className="container guia-detalle-container">
        <div className="detalle-barra">
          <Link to="/guias" className="btn btn-ghost btn-sm">
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            Volver a guías
          </Link>

          {puedeEditar && (
            <div className="detalle-barra-acciones">
              <span
                className={`social-pill ${pub.is_published ? 'publica' : 'borrador'}`}
              >
                {pub.is_published ? 'Publicada' : 'Borrador'}
              </span>
              <Link
                to={`/guias/editor/${pub.id}`}
                className="btn btn-ghost btn-sm"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  edit
                </span>
                Editar
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void cambiarPublicacion()}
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
                  setPorEliminar(true)
                }}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  delete
                </span>
                Eliminar
              </button>
            </div>
          )}
        </div>

        {errorAccion && (
          <div className="form-error social-alerta" role="alert">
            {errorAccion}
          </div>
        )}

        {!pub.is_published && (
          <p className="social-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              visibility_off
            </span>
            Este borrador solo es visible para su autor y para moderadores.
            Publicalo para que aparezca en el listado público.
          </p>
        )}

        <article className="guia-detalle">
          <header className="guia-detalle-cabecera">
            <span className="guia-detalle-categoria">
              {categoria?.name ?? tipoLabel} · {tipoLabel}
            </span>
            <h1>{pub.title}</h1>
            {pub.summary && <p className="guia-detalle-resumen">{pub.summary}</p>}

            <div className="guia-detalle-meta">
              {autor?.username ? (
                <Link to={`/perfil/${autor.username}`} className="guia-detalle-autor">
                  <Avatar perfil={autor} tamano={34} />
                  <span>
                    <strong>{autorNombre}</strong>
                    <small>{nombreUsuario(autor)}</small>
                  </span>
                </Link>
              ) : (
                <span className="guia-detalle-autor">
                  <span className="guia-equipo-avatar guia-equipo-avatar-grande" aria-hidden="true">
                    <span className="material-symbols-outlined">verified</span>
                  </span>
                  <span>
                    <strong>{autorNombre}</strong>
                    <small>Contenido editorial</small>
                  </span>
                </span>
              )}
              <span className="guia-detalle-dato">
                <span className="material-symbols-outlined" aria-hidden="true">
                  calendar_today
                </span>
                {pub.published_at
                  ? fechaCorta(pub.published_at)
                  : `Editada ${fechaRelativaSocial(fecha)}`}
              </span>
              <span className="guia-detalle-dato">
                <span className="material-symbols-outlined" aria-hidden="true">
                  schedule
                </span>
                {minutos} min de lectura
              </span>
              <span className="guia-detalle-dato">
                <span className="material-symbols-outlined" aria-hidden="true">
                  forum
                </span>
                {comentarios} {comentarios === 1 ? 'comentario' : 'comentarios'}
              </span>
            </div>
          </header>

          {pub.cover_url && (
            <figure className="guia-detalle-portada">
              <img
                src={pub.cover_url}
                alt=""
                onError={(e) => {
                  e.currentTarget.parentElement?.style.setProperty('display', 'none')
                }}
              />
            </figure>
          )}

          <div className="guia-detalle-cuerpo">
            <GuiaBloques bloques={bloques} />
          </div>

          <footer className="guia-detalle-pie">
            {autor?.username ? (
              <Link
                to={`/perfil/${autor.username}`}
                className="guia-detalle-firma"
              >
                <Avatar perfil={autor} tamano={40} />
                <span>
                  Escrito por <strong>{autorNombre}</strong>
                </span>
              </Link>
            ) : (
              <span className="guia-detalle-firma">
                <span className="guia-equipo-avatar guia-equipo-avatar-grande" aria-hidden="true">
                  <span className="material-symbols-outlined">verified</span>
                </span>
                <span>
                  Escrito por <strong>{autorNombre}</strong>
                </span>
              </span>
            )}
            <div className="guia-detalle-acciones-pie">
              <Link to="/guias" className="btn btn-ghost btn-sm">
                Más guías
              </Link>
              {puedeEditar && (
                <Link
                  to={`/guias/editor/${pub.id}`}
                  className="btn btn-primary btn-sm"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    edit
                  </span>
                  Editar guía
                </Link>
              )}
            </div>
          </footer>
        </article>

        {pub.is_published ? (
          <Comentarios
            publicationId={pub.id}
            duenoId={pub.author_id}
            onCountChange={actualizarComentarios}
          />
        ) : (
          <section className="detalle-card comentarios-cerrados">
            <h2>
              <span className="material-symbols-outlined" aria-hidden="true">
                forum
              </span>
              Comentarios
            </h2>
            <p>
              Los comentarios se habilitan cuando la guía se publica.
            </p>
          </section>
        )}
      </div>

      {porEliminar && (
        <ConfirmDialog
          titulo="Eliminar guía"
          descripcion={
            <>
              ¿Seguro que querés eliminar <strong>«{pub.title}»</strong>? También
              se borrarán sus comentarios. Esta acción no se puede deshacer.
            </>
          }
          confirmarLabel="Eliminar"
          peligro
          ocupado={eliminando}
          error={errorEliminar}
          onConfirmar={() => void confirmarEliminar()}
          onCancelar={() => setPorEliminar(false)}
        />
      )}
    </div>
  )
}
