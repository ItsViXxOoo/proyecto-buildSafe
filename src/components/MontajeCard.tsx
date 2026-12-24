import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { fmtPrecio } from '../lib/formato'
import { metaProposito, nombreVisible } from '../lib/social'
import type { MontajeResumen } from '../lib/montajes'
import { Avatar } from './Avatar'

interface MontajeCardProps {
  montaje: MontajeResumen
  liked?: boolean
  saved?: boolean
  onLike?: () => void
  onSave?: () => void
  onRequiereSesion?: () => void
  mostrarGuardar?: boolean
  ocupado?: boolean
}

export function MontajeCard({
  montaje,
  liked = false,
  saved = false,
  onLike,
  onSave,
  onRequiereSesion,
  mostrarGuardar = true,
  ocupado = false,
}: MontajeCardProps) {
  const { user } = useAuth()
  const { build, autor, piezas, precio, portada, stats } = montaje
  const esPropio = user?.id === build.user_id
  const proposito = metaProposito(build.purpose)
  const autorNombre = nombreVisible(autor)

  function alternarLike() {
    if (esPropio) return
    if (!user) {
      onRequiereSesion?.()
      return
    }
    onLike?.()
  }

  function alternarGuardado() {
    if (esPropio) return
    if (!user) {
      onRequiereSesion?.()
      return
    }
    onSave?.()
  }

  return (
    <article className="montaje-card">
      <Link
        to={`/montajes/${build.id}`}
        className="montaje-portada"
        aria-label={`Ver montaje ${build.title}`}
      >
        {portada ? (
          <img
            src={portada}
            alt=""
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        ) : (
          <span className="montaje-portada-vacia" aria-hidden="true">
            <span className="material-symbols-outlined">desktop_windows</span>
          </span>
        )}
        {proposito && (
          <span className="montaje-pill">
            <span className="material-symbols-outlined" aria-hidden="true">
              {proposito.icono}
            </span>
            {proposito.label}
          </span>
        )}
      </Link>

      <div className="montaje-cuerpo">
        <div className="montaje-cabecera">
          <h3>
            <Link to={`/montajes/${build.id}`}>{build.title}</Link>
          </h3>
          {autor?.username ? (
            <Link
              to={`/perfil/${autor.username}`}
              className="montaje-autor"
              title={`Ver perfil de ${autorNombre}`}
            >
              <Avatar perfil={autor} tamano={26} />
              <span>{autorNombre}</span>
            </Link>
          ) : (
            <span className="montaje-autor">
              <Avatar perfil={autor} tamano={26} />
              <span>{autorNombre}</span>
            </span>
          )}
        </div>

        {build.description && (
          <p className="montaje-descripcion">{build.description}</p>
        )}

        <div className="montaje-meta">
          <strong className="montaje-precio">{fmtPrecio(precio)}</strong>
          <span>
            {piezas.length} {piezas.length === 1 ? 'pieza' : 'piezas'}
          </span>
        </div>

        <div className="montaje-pie">
          <div className="montaje-stats">
            <span title={`${stats.like_count} me gusta`}>
              <span className="material-symbols-outlined" aria-hidden="true">
                favorite
              </span>
              {stats.like_count}
            </span>
            <span title={`${stats.comment_count} comentarios`}>
              <span className="material-symbols-outlined" aria-hidden="true">
                forum
              </span>
              {stats.comment_count}
            </span>
            {stats.rating_count > 0 && (
              <span title={`${stats.rating_count} valoraciones`}>
                <span className="material-symbols-outlined" aria-hidden="true">
                  star
                </span>
                {stats.rating_avg.toFixed(1)}
              </span>
            )}
          </div>

          <div className="montaje-acciones">
            <button
              type="button"
              className={`montaje-accion${liked ? ' activa' : ''}`}
              onClick={alternarLike}
              disabled={esPropio || ocupado}
              aria-pressed={liked}
              aria-label={
                esPropio
                  ? 'No podés dar me gusta a tu propio montaje'
                  : liked
                    ? 'Quitar me gusta'
                    : 'Dar me gusta'
              }
              title={
                esPropio
                  ? 'No podés dar me gusta a tu propio montaje'
                  : liked
                    ? 'Quitar me gusta'
                    : 'Dar me gusta'
              }
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {liked ? 'favorite' : 'favorite_border'}
              </span>
              <span className="montaje-accion-texto">
                {liked ? 'Te gusta' : 'Me gusta'}
              </span>
            </button>

            {mostrarGuardar && (
              <button
                type="button"
                className={`montaje-accion${saved ? ' activa' : ''}`}
                onClick={alternarGuardado}
                disabled={esPropio || ocupado}
                aria-pressed={saved}
                aria-label={
                  esPropio
                    ? 'No podés guardar tu propio montaje'
                    : saved
                      ? 'Quitar de guardados'
                      : 'Guardar montaje'
                }
                title={
                  esPropio
                    ? 'No podés guardar tu propio montaje'
                    : saved
                      ? 'Quitar de guardados'
                      : 'Guardar en favoritos'
                }
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {saved ? 'bookmark' : 'bookmark_border'}
                </span>
                <span className="montaje-accion-texto">
                  {saved ? 'Guardado' : 'Guardar'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
