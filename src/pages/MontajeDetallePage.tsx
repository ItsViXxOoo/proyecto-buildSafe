import { IconoInterfaz } from '../components/IconoInterfaz'
import { IndicePagina } from '../components/IndicePagina'
import { AyudaContextual } from '../components/AyudaContextual'
import { TerminoTecnico } from '../components/TerminoTecnico'
import { TextoConAyuda } from '../components/TextoConAyuda'
import { anotarTerminos } from '../lib/terminosLectura'
import { Aviso } from '../components/Aviso'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { BIBLIOTECA } from '../lib/biblioteca'
import { fmtPrecio } from '../lib/formato'
import { fotoUrl } from '../builder-avanzado/fotos'
import { NivelBadge } from '../builder-rapido/NivelBadge'
import { useMontajeDetalle } from '../hooks/useMontajes'
import { Avatar } from '../components/Avatar'
import { Comentarios } from '../components/Comentarios'
import { fechaRelativaSocial } from '../lib/publicaciones'
import {
  mensajeErrorSocial,
  metaProposito,
  nombreUsuario,
  nombreVisible,
} from '../lib/social'

export const ETIQUETAS_PIEZA: Record<string, string> = {
  cpu: 'Procesador',
  motherboard: 'Placa madre',
  ram: 'Memoria RAM',
  gpu: 'Tarjeta gráfica',
  storage: 'Almacenamiento',
  psu: 'Fuente de poder',
  case: 'Gabinete',
  cooler: 'Refrigeración',
}

export function MontajeDetallePage() {
  const { id } = useParams()
  const { user, showToast } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const desdeGuardados = location.state?.origen === BIBLIOTECA.guardados
  const volverA = desdeGuardados ? BIBLIOTECA.guardados : '/montajes'
  const {
    montaje,
    loading,
    error,
    liked,
    saved,
    siguiendo,
    miRating,
    refresh,
    toggleLike,
    toggleSave,
    toggleFollow,
    calificar,
    quitarCalificacion,
    actualizarStats,
  } = useMontajeDetalle(id)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  function pedirSesion() {
    navigate('/login', {
      state: { from: `${location.pathname}${location.search}` },
    })
  }

  async function ejecutar(clave: string, fn: () => Promise<void>) {
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    setOcupado(clave)
    try {
      await fn()
    } catch (e) {
      setErrorAccion(mensajeErrorSocial(e))
    } finally {
      setOcupado(null)
    }
  }

  async function compartir() {
    if (!montaje) return
    const url = `${window.location.origin}/montajes/${montaje.build.id}`
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: montaje.build.title,
          text: 'Mirá este montaje en BuildSafe',
          url,
        })
        return
      }
      await navigator.clipboard.writeText(url)
      showToast('Enlace copiado')
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(url)
        showToast('Enlace copiado')
      } catch {
        setErrorAccion('No pudimos compartir el enlace. Copialo desde la barra de direcciones.')
      }
    }
  }

  if (loading) {
    return (
      <div className="social-page montaje-detalle-page">
        <div className="container social-container" aria-busy="true">
          <div className="skeleton detalle-skeleton-barra" />
          <div className="skeleton detalle-skeleton-portada" />
          <div className="montaje-detalle-grid">
            <div className="detalle-card">
              <div className="skeleton detalle-skeleton-linea ancha" />
              <div className="skeleton detalle-skeleton-linea" />
              <div className="skeleton detalle-skeleton-linea corta" />
            </div>
            <div className="detalle-card">
              <div className="skeleton detalle-skeleton-linea" />
              <div className="skeleton detalle-skeleton-linea corta" />
            </div>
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
            <h1>No pudimos cargar el montaje</h1>
            <p>{error}</p>
            <button type="button" className="btn btn-primary" onClick={refresh}>
              Reintentar
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!montaje) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className="social-vacio">
            <span className="material-symbols-outlined" aria-hidden="true">
              search_off
            </span>
            <h1>Montaje no encontrado</h1>
            <p>
              Puede que el enlace sea incorrecto o que el autor lo haya marcado
              como privado.
            </p>
            <Link to={volverA} className="btn btn-primary">
              {desdeGuardados ? 'Volver a montajes guardados' : 'Ver montajes públicos'}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const { build, autor, piezas, portada, stats } = montaje
  const esPropio = user?.id === build.user_id
  const proposito = metaProposito(build.purpose)
  const autorNombre = nombreVisible(autor)
  const fecha = build.published_at ?? build.created_at
  const promedio =
    stats.rating_count > 0 ? stats.rating_avg.toFixed(1) : null

  return (
    <div className="social-page montaje-detalle-page">
      <div className="container social-container">
        <div className="detalle-barra">
          <Link to={volverA} className="btn btn-ghost btn-sm">
            <IconoInterfaz nombre="arrow_back" />
            {desdeGuardados ? 'Volver a montajes guardados' : 'Volver a montajes'}
          </Link>
          {esPropio && (
            <div className="detalle-barra-acciones">
              <span
                className={`social-pill ${build.is_public ? 'publica' : 'borrador'}`}
              >
                {build.is_public ? 'Pública' : 'Privada'}
              </span>
              <Link
                to={`/builder-avanzado?build=${build.id}`}
                className="btn btn-ghost btn-sm"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  edit
                </span>
                Editar montaje
              </Link>
            </div>
          )}
        </div>

        {!build.is_public && esPropio && (
          <p className="social-nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              lock
            </span>
            Este montaje es privado: solo vos podés verlo. Hacelo público desde
            tu perfil para compartirlo con la comunidad.
          </p>
        )}

        <div className="montaje-detalle-portada">
          {portada ? (
            <img
              src={portada}
              alt=""
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          ) : (
            <span className="montaje-detalle-portada-vacia" aria-hidden="true">
              <span className="material-symbols-outlined">desktop_windows</span>
            </span>
          )}
          {proposito && (
            <span className="montaje-pill montaje-detalle-pill">
              <span className="material-symbols-outlined" aria-hidden="true">
                {proposito.icono}
              </span>
              {proposito.label}
            </span>
          )}
        </div>

        <IndicePagina secciones={[
          { id: 'piezas-titulo', etiqueta: 'Piezas del montaje' },
          { id: 'rating-titulo', etiqueta: 'Valoraciones' },
        ]} />
        <div className="montaje-detalle-grid">
          <div className="montaje-detalle-main">
            <header className="montaje-detalle-cabecera">
              <div>
                <h1>{build.title}</h1>
                {build.description && (
                  <p className="montaje-detalle-descripcion">
                    <TextoConAyuda fragmentos={anotarTerminos(build.description)} />
                  </p>
                )}
              </div>
              <div className="montaje-detalle-autor">
                <Avatar perfil={autor} tamano={44} />
                <div className="montaje-detalle-autor-texto">
                  {autor?.username ? (
                    <Link to={`/perfil/${autor.username}`}>
                      {autorNombre}
                    </Link>
                  ) : (
                    <strong>{autorNombre}</strong>
                  )}
                  {autor?.username && (
                    <span>{nombreUsuario(autor)}</span>
                  )}
                </div>
                {esPropio ? (
                  <span className="social-pill">Tu montaje</span>
                ) : (
                  <button
                    type="button"
                    className={`btn btn-sm ${siguiendo ? 'btn-ghost' : 'btn-primary'}`}
                    onClick={() =>
                      void ejecutar('follow', async () => {
                        await toggleFollow()
                        showToast(siguiendo ? 'Dejaste de seguir a este autor' : 'Ahora seguís a este autor')
                      })
                    }
                    disabled={ocupado === 'follow'}
                    aria-pressed={siguiendo}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {siguiendo ? 'how_to_reg' : 'person_add'}
                    </span>
                    {siguiendo ? 'Siguiendo' : 'Seguir'}
                  </button>
                )}
              </div>
            </header>

            {errorAccion && (
              <Aviso tipo="error" className="social-alerta">
                {errorAccion}
              </Aviso>
            )}

            <div className="montaje-detalle-acciones">
              <button
                type="button"
                className={`montaje-accion montaje-accion-grande${liked ? ' activa' : ''}`}
                onClick={() =>
                  void ejecutar('like', async () => {
                    await toggleLike()
                  })
                }
                disabled={esPropio || ocupado === 'like'}
                aria-pressed={liked}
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
                {liked ? 'Te gusta' : 'Me gusta'} · {stats.like_count}
              </button>

              <button
                type="button"
                className={`montaje-accion montaje-accion-grande${saved ? ' activa' : ''}`}
                onClick={() =>
                  void ejecutar('save', async () => {
                    await toggleSave()
                    showToast(saved ? 'Montaje quitado de guardados' : 'Montaje guardado')
                  })
                }
                disabled={esPropio || ocupado === 'save'}
                aria-pressed={saved}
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
                {saved ? 'Guardado' : 'Guardar'}
              </button>

              <button
                type="button"
                className="montaje-accion montaje-accion-grande"
                onClick={() => void compartir()}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  share
                </span>
                Compartir
              </button>
            </div>

            <section className="detalle-card rating-card" aria-labelledby="rating-titulo">
              <div className="rating-info">
                <h2 id="rating-titulo" className="destino-seccion" tabIndex={-1}>Valoración de la comunidad</h2>
                {promedio ? (
                  <p className="rating-promedio">
                    <span className="material-symbols-outlined" aria-hidden="true">
                      star
                    </span>
                    <strong>{promedio}</strong> / 5
                    <span>
                      · {stats.rating_count}{' '}
                      {stats.rating_count === 1 ? 'valoración' : 'valoraciones'}
                    </span>
                  </p>
                ) : (
                  <p className="rating-sin-datos">Sin valoraciones todavía.</p>
                )}
              </div>

              {esPropio ? (
                <p className="rating-aviso">
                  No podés valorar tu propio montaje.
                </p>
              ) : !user ? (
                <p className="rating-aviso">
                  <button
                    type="button"
                    className="btn-link-inline"
                    onClick={pedirSesion}
                  >
                    Iniciá sesión
                  </button>{' '}
                  para valorar este montaje del 1 al 5.
                </p>
              ) : (
                <div className="rating-controles">
                  <div
                    className="rating-estrellas"
                    role="group"
                    aria-label="Tu valoración de 1 a 5 estrellas"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`rating-estrella${n <= (miRating ?? 0) ? ' activa' : ''}`}
                        onClick={() =>
                          void ejecutar('rating', async () => {
                            await calificar(n)
                            showToast(`Valoraste este montaje con ${n}/5`)
                          })
                        }
                        disabled={ocupado === 'rating'}
                        aria-label={`Valorar con ${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                        aria-pressed={miRating === n}
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          {n <= (miRating ?? 0) ? 'star' : 'star_border'}
                        </span>
                      </button>
                    ))}
                  </div>
                  {miRating != null && (
                    <button
                      type="button"
                      className="btn-link-inline rating-quitar"
                      onClick={() =>
                        void ejecutar('rating', async () => {
                          await quitarCalificacion()
                          showToast('Valoración eliminada')
                        })
                      }
                      disabled={ocupado === 'rating'}
                    >
                      Quitar mi valoración
                    </button>
                  )}
                </div>
              )}
            </section>

            <section className="detalle-card piezas-card" aria-labelledby="piezas-titulo">
              <div className="piezas-cabecera">
                <h2 id="piezas-titulo" className="destino-seccion" tabIndex={-1}>Piezas del montaje</h2>
                <span>
                  {piezas.length} {piezas.length === 1 ? 'pieza' : 'piezas'}
                </span>
              </div>
              {piezas.length > 0 && (
                <AyudaContextual titulo="¿Cómo leo esta lista?">
                  <p>Seleccioná el tipo de pieza para saber para qué sirve. El nombre del modelo abre su ficha técnica.</p>
                  <p><TerminoTecnico termino="Nivel de rendimiento" /> resume cómo se ubica la pieza frente a otras de su tipo.</p>
                </AyudaContextual>
              )}
              {piezas.length === 0 ? (
                <p className="piezas-vacio">
                  Este montaje no tiene piezas cargadas en el catálogo.
                </p>
              ) : (
                <ul className="piezas-lista">
                  {piezas.map(({ pieza, componente, slug }) => {
                    const cantidad = pieza.quantity ?? 1
                    const unitario =
                      pieza.price_snapshot ?? componente.current_price ?? null
                    const subtotal = unitario != null ? unitario * cantidad : null
                    return (
                      <li key={pieza.id} className="montaje-pieza">
                        <div className="montaje-pieza-foto">
                          {componente.image_url ? (
                            <img
                              src={fotoUrl(componente.image_url, 160) ?? ''}
                              alt=""
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          ) : <IconoInterfaz nombre="memory" />}
                        </div>
                        <div className="montaje-pieza-info">
                          <span className="montaje-pieza-tipo">
                            <TerminoTecnico termino={ETIQUETAS_PIEZA[slug] ?? 'Pieza'} />
                            {cantidad > 1 ? ` ×${cantidad}` : ''}
                          </span>
                          <Link
                            to={`/componente/${componente.id}`}
                            state={{ volver: `${location.pathname}${location.search}`, estado: location.state }}
                          >
                            {componente.name}
                          </Link>
                          <div className="montaje-pieza-meta">
                            {componente.brand && <span>{componente.brand}</span>}
                            <NivelBadge tier={componente.performance_tier} />
                          </div>
                        </div>
                        <div className="montaje-pieza-precio">
                          <strong>{fmtPrecio(subtotal)}</strong>
                          {cantidad > 1 && unitario != null && (
                            <span>
                              {cantidad} × {fmtPrecio(unitario)}
                            </span>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
              <div className="piezas-total">
                <TerminoTecnico termino="Precio total estimado" />
                <strong>{fmtPrecio(montaje.precio)}</strong>
              </div>
            </section>

            {build.is_public ? (
              <Comentarios
                buildId={build.id}
                duenoId={build.user_id}
                onCountChange={(total) =>
                  actualizarStats({ ...stats, comment_count: total })
                }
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
                  Los comentarios se habilitan cuando el montaje se publica en
                  la comunidad.
                </p>
              </section>
            )}
          </div>

          <aside className="montaje-detalle-aside" aria-label="Resumen del montaje">
            <div className="detalle-card resumen-card">
              <span className="resumen-etiqueta">Precio total estimado</span>
              <strong className="resumen-precio">{fmtPrecio(montaje.precio)}</strong>
              <p className="resumen-fecha">
                <span className="material-symbols-outlined" aria-hidden="true">
                  schedule
                </span>
                {build.is_public
                  ? `Publicado ${fechaRelativaSocial(fecha)}`
                  : `Actualizado ${fechaRelativaSocial(build.updated_at)}`}
              </p>
              <p className="resumen-nota">
                Precios de referencia en dólares del catálogo. Confirmá el valor
                y el stock en la tienda antes de comprar.
              </p>
              <div className="resumen-stats">
                <div>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    favorite
                  </span>
                  <strong>{stats.like_count}</strong>
                  <span>Me gusta</span>
                </div>
                <div>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    forum
                  </span>
                  <strong>{stats.comment_count}</strong>
                  <span>Comentarios</span>
                </div>
                <div>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    star
                  </span>
                  <strong>{promedio ?? '—'}</strong>
                  <span>Valoración</span>
                </div>
              </div>
              <div className="resumen-acciones">
                {autor?.username ? (
                  <Link
                    to={`/perfil/${autor.username}`}
                    className="btn btn-ghost btn-sm"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      person
                    </span>
                    Ver perfil del autor
                  </Link>
                ) : null}
                <Link to="/comparador" className="btn btn-ghost btn-sm">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    compare_arrows
                  </span>
                  Comparar piezas
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
