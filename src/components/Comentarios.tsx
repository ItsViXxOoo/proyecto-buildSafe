import { Aviso } from './Aviso'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useComentarios, type ComentarioHilo } from '../hooks/useComentarios'
import { mensajeErrorSocial, nombreVisible } from '../lib/social'
import { fechaRelativaSocial } from '../lib/publicaciones'
import { Avatar } from './Avatar'

interface ComentariosProps {
  buildId?: string
  publicationId?: string
  /** Dueño del montaje o autor de la guía: puede moderar comentarios. */
  duenoId?: string | null
  onCountChange?: (total: number) => void
}

const MAX_COMENTARIO = 2000

export function Comentarios({
  buildId,
  publicationId,
  duenoId,
  onCountChange,
}: ComentariosProps) {
  const { user, showToast } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const userId = user?.id ?? null
  const {
    hilos,
    total,
    loading,
    error,
    esModerador,
    comentar,
    editar,
    eliminar,
    alternarLike,
    refresh,
  } = useComentarios({ buildId, publicationId }, onCountChange)

  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [respondiendo, setRespondiendo] = useState<string | null>(null)
  const [textoRespuesta, setTextoRespuesta] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const [textoEdicion, setTextoEdicion] = useState('')
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  function pedirSesion() {
    navigate('/login', { state: { from: location.pathname } })
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    setEnviando(true)
    try {
      await comentar(texto)
      setTexto('')
      showToast('Comentario publicado')
    } catch (err) {
      setErrorAccion(mensajeErrorSocial(err))
    } finally {
      setEnviando(false)
    }
  }

  async function enviarRespuesta(e: FormEvent, parentId: string) {
    e.preventDefault()
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    setOcupado(true)
    try {
      await comentar(textoRespuesta, parentId)
      setTextoRespuesta('')
      setRespondiendo(null)
      showToast('Respuesta publicada')
    } catch (err) {
      setErrorAccion(mensajeErrorSocial(err))
    } finally {
      setOcupado(false)
    }
  }

  async function guardarEdicion(id: string) {
    setErrorAccion(null)
    setOcupado(true)
    try {
      await editar(id, textoEdicion)
      setEditando(null)
      setTextoEdicion('')
      showToast('Comentario actualizado')
    } catch (err) {
      setErrorAccion(mensajeErrorSocial(err))
    } finally {
      setOcupado(false)
    }
  }

  async function borrar(id: string) {
    setErrorAccion(null)
    setOcupado(true)
    try {
      await eliminar(id)
      setConfirmando(null)
      showToast('Comentario eliminado')
    } catch (err) {
      setErrorAccion(mensajeErrorSocial(err))
    } finally {
      setOcupado(false)
    }
  }

  async function like(hilo: ComentarioHilo) {
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    try {
      await alternarLike(hilo)
    } catch (err) {
      setErrorAccion(mensajeErrorSocial(err))
    }
  }

  function puedeBorrar(hilo: ComentarioHilo): boolean {
    if (!userId) return false
    return (
      hilo.comentario.author_id === userId ||
      (duenoId != null && duenoId === userId) ||
      esModerador
    )
  }

  function renderComentario(hilo: ComentarioHilo, esRespuesta: boolean) {
    const c = hilo.comentario
    const autor = hilo.autor
    const propio = userId != null && c.author_id === userId
    const nombre = nombreVisible(autor)
    const enEdicion = editando === c.id
    const enConfirmacion = confirmando === c.id

    return (
      <article
        key={c.id}
        className={`comentario${esRespuesta ? ' comentario-respuesta' : ''}`}
      >
        <Avatar perfil={autor} tamano={esRespuesta ? 30 : 38} />
        <div className="comentario-cuerpo">
          <div className="comentario-cabecera">
            {autor?.username ? (
              <Link to={`/perfil/${autor.username}`} className="comentario-autor">
                {nombre}
              </Link>
            ) : (
              <span className="comentario-autor">{nombre}</span>
            )}
            <span className="comentario-fecha">{fechaRelativaSocial(c.created_at)}</span>
            {c.updated_at !== c.created_at && (
              <span className="comentario-editado">editado</span>
            )}
          </div>

          {enEdicion ? (
            <div className="comentario-editor">
              <textarea
                value={textoEdicion}
                onChange={(e) => setTextoEdicion(e.target.value)}
                rows={3}
                maxLength={MAX_COMENTARIO}
                aria-label="Editar comentario"
              />
              <div className="comentario-acciones">
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={() => guardarEdicion(c.id)}
                  disabled={ocupado || !textoEdicion.trim()}
                >
                  Guardar
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => {
                    setEditando(null)
                    setTextoEdicion('')
                  }}
                  disabled={ocupado}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <p className="comentario-texto">{c.content}</p>
          )}

          {!enEdicion && (
            <div className="comentario-acciones">
              <button
                type="button"
                className={`comentario-accion${hilo.meGusta ? ' activa' : ''}`}
                onClick={() => like(hilo)}
                aria-pressed={hilo.meGusta}
                aria-label={hilo.meGusta ? 'Quitar me gusta' : 'Me gusta'}
              >
                <span className="material-symbols-outlined">
                  {hilo.meGusta ? 'favorite' : 'favorite_border'}
                </span>
                {hilo.likes > 0 ? hilo.likes : 'Me gusta'}
              </button>

              {!esRespuesta && (
                <button
                  type="button"
                  className="comentario-accion"
                  onClick={() => {
                    setRespondiendo(respondiendo === c.id ? null : c.id)
                    setTextoRespuesta('')
                  }}
                >
                  <span className="material-symbols-outlined">reply</span>
                  Responder
                </button>
              )}

              {propio && !enEdicion && (
                <button
                  type="button"
                  className="comentario-accion"
                  onClick={() => {
                    setEditando(c.id)
                    setTextoEdicion(c.content)
                  }}
                >
                  <span className="material-symbols-outlined">edit</span>
                  Editar
                </button>
              )}

              {puedeBorrar(hilo) && !enConfirmacion && (
                <button
                  type="button"
                  className="comentario-accion peligro"
                  onClick={() => setConfirmando(c.id)}
                >
                  <span className="material-symbols-outlined">delete</span>
                  Eliminar
                </button>
              )}

              {enConfirmacion && (
                <span className="comentario-confirmar">
                  ¿Eliminar comentario?
                  <button
                    type="button"
                    className="comentario-accion peligro"
                    onClick={() => borrar(c.id)}
                    disabled={ocupado}
                  >
                    Sí
                  </button>
                  <button
                    type="button"
                    className="comentario-accion"
                    onClick={() => setConfirmando(null)}
                    disabled={ocupado}
                  >
                    No
                  </button>
                </span>
              )}
            </div>
          )}

          {respondiendo === c.id && (
            <form
              className="comentario-responder"
              onSubmit={(e) => enviarRespuesta(e, c.id)}
            >
              <textarea
                value={textoRespuesta}
                onChange={(e) => setTextoRespuesta(e.target.value)}
                placeholder={`Respondé a ${nombre}...`}
                rows={2}
                maxLength={MAX_COMENTARIO}
                aria-label={`Responder a ${nombre}`}
              />
              <div className="comentario-acciones">
                <button
                  type="submit"
                  className="btn btn-primary btn-xs"
                  disabled={ocupado || !textoRespuesta.trim()}
                >
                  {ocupado ? 'Enviando...' : 'Publicar respuesta'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setRespondiendo(null)}
                  disabled={ocupado}
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          {hilo.respuestas.length > 0 && (
            <div className="comentario-respuestas">
              {hilo.respuestas.map((r) => renderComentario(r, true))}
            </div>
          )}
        </div>
      </article>
    )
  }

  return (
    <section className="comentarios" aria-labelledby="comentarios-titulo">
      <div className="comentarios-cabecera">
        <h2 id="comentarios-titulo">
          <span className="material-symbols-outlined" aria-hidden="true">
            forum
          </span>
          Comentarios <span className="comentarios-total">{total}</span>
        </h2>
      </div>

      {error && (
        <Aviso tipo="error">
          {error}{' '}
          <button type="button" className="btn-link-inline" onClick={refresh}>
            Reintentar
          </button>
        </Aviso>
      )}
      {errorAccion && (
        <Aviso tipo="error">
          {errorAccion}
        </Aviso>
      )}

      {user ? (
        <form className="comentario-form" onSubmit={enviar}>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Compartí tu opinión o una duda sobre este montaje..."
            rows={3}
            maxLength={MAX_COMENTARIO}
            aria-label="Nuevo comentario"
          />
          <div className="comentario-form-pie">
            <span className="comentario-contador">
              {texto.length}/{MAX_COMENTARIO}
            </span>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={enviando || !texto.trim()}
            >
              {enviando ? 'Publicando...' : 'Publicar comentario'}
            </button>
          </div>
        </form>
      ) : (
        <div className="comentarios-login">
          <p>Iniciá sesión para comentar, responder y dar me gusta.</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={pedirSesion}>
            Iniciar sesión
          </button>
        </div>
      )}

      {loading ? (
        <div className="comentarios-cargando" aria-busy="true">
          <div className="skeleton comentario-skeleton" />
          <div className="skeleton comentario-skeleton" />
        </div>
      ) : hilos.length === 0 ? (
        <div className="comentarios-vacio">
          <span className="material-symbols-outlined" aria-hidden="true">
            chat_bubble
          </span>
          <p>Todavía no hay comentarios. Sé la primera persona en participar.</p>
        </div>
      ) : (
        <div className="comentarios-lista">{hilos.map((h) => renderComentario(h, false))}</div>
      )}
    </section>
  )
}
