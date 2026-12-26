import { IndicePagina } from '../components/IndicePagina'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { RedesPerfil } from '../components/RedesPerfil'
import { Aviso } from '../components/Aviso'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { usePerfilPublico } from '../hooks/usePerfilPublico'
import { useMontajesFeed } from '../hooks/useMontajes'
import { Avatar } from '../components/Avatar'
import { MontajeCard } from '../components/MontajeCard'
import { GuiaCard } from '../components/GuiaCard'
import { mensajeErrorSocial, nombreVisible } from '../lib/social'
import type { MontajeResumen } from '../lib/montajes'

function fechaMiembro(iso: string): string {
  const texto = new Date(iso)
    .toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })
    .replace('.', '')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function PerfilPublicoPage() {
  const { username } = useParams()
  const { user, showToast } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { datos, loading, error, siguiendo, refresh, toggleFollow } =
    usePerfilPublico(username)

  const [siguiendoOcupado, setSiguiendoOcupado] = useState(false)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [ocupadoLike, setOcupadoLike] = useState<string | null>(null)

  const feed = useMontajesFeed(datos?.perfil.id, { activo: Boolean(datos) })

  function pedirSesion() {
    navigate('/login', {
      state: { from: `${location.pathname}${location.search}` },
    })
  }

  async function alternarSeguir() {
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    setSiguiendoOcupado(true)
    try {
      await toggleFollow()
      showToast(siguiendo ? 'Dejaste de seguir a este autor' : 'Ahora seguís a este autor')
    } catch (e) {
      setErrorAccion(mensajeErrorSocial(e))
    } finally {
      setSiguiendoOcupado(false)
    }
  }

  async function accionMontaje(
    montaje: MontajeResumen,
    tipo: 'like' | 'save',
  ) {
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    setOcupadoLike(montaje.build.id)
    try {
      if (tipo === 'like') {
        await feed.toggleLike(montaje)
      } else {
        await feed.toggleSave(montaje)
        showToast(feed.saves.has(montaje.build.id) ? 'Montaje quitado de guardados' : 'Montaje guardado')
      }
    } catch (e) {
      setErrorAccion(mensajeErrorSocial(e))
    } finally {
      setOcupadoLike(null)
    }
  }

  if (loading) {
    return (
      <div className="social-page perfil-publico-page">
        <div className="container social-container" aria-busy="true">
          <div className="skeleton publico-hero-skeleton" />
          <div className="montajes-grid">
            {[0, 1, 2].map((i) => (
              <div key={i} className="montaje-card montaje-skeleton">
                <div className="skeleton montaje-skeleton-portada" />
                <div className="montaje-cuerpo">
                  <div className="skeleton montaje-skeleton-linea" />
                  <div className="skeleton montaje-skeleton-linea corta" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !datos) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className={`social-vacio${error ? ' social-vacio-error' : ''}`} role={error ? 'alert' : undefined}>
            <span className="material-symbols-outlined" aria-hidden="true">
              {error ? 'error' : 'person_off'}
            </span>
            <h1>{error ? 'No pudimos cargar el perfil' : 'Perfil no encontrado'}</h1>
            <p>
              {error
                ? 'El perfil no se pudo cargar en este momento. Podés reintentar desde acá.'
                : `No existe ningún usuario con el nombre «${username ?? ''}».`}
            </p>
            <div className="social-vacio-acciones">
              {error && (
                <button type="button" className="btn btn-primary" onClick={refresh}>
                  Reintentar
                </button>
              )}
              <Link to="/montajes" className="btn btn-ghost">
                Ver montajes
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const { perfil, stats, guias } = datos
  const esPropio = user?.id === perfil.id
  const nombre = nombreVisible(perfil)

  return (
    <div className="social-page perfil-publico-page">
      <div className="container social-container">
        <section className="publico-hero">
          <div className="publico-hero-cabecera">
            <div className="publico-identidad">
              <Avatar perfil={perfil} tamano={92} className="publico-avatar" />
              <div className="publico-identidad-texto">
                <span className="social-eyebrow">Perfil público</span>
                <h1>{nombre}</h1>
                <p className="publico-username">@{perfil.username}</p>
                <p className="publico-miembro">
                  Miembro desde {fechaMiembro(perfil.created_at)}
                </p>
              </div>
            </div>

            <div className="publico-acciones">
              {esPropio ? (
                <Link to="/perfil" className="btn btn-ghost">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    edit
                  </span>
                  Editar mi perfil
                </Link>
              ) : (
                <button
                  type="button"
                  className={`btn ${siguiendo ? 'btn-ghost' : 'btn-primary'}`}
                  onClick={() => void alternarSeguir()}
                  disabled={siguiendoOcupado}
                  aria-pressed={siguiendo}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {siguiendo ? 'how_to_reg' : 'person_add'}
                  </span>
                  {siguiendo ? 'Siguiendo' : 'Seguir'}
                </button>
              )}
              <Link to="/montajes" className="btn btn-ghost">
                <span className="material-symbols-outlined" aria-hidden="true">
                  explore
                </span>
                Explorar montajes
              </Link>
            </div>
          </div>

          <div className="publico-bio">
            <h2>Sobre este usuario</h2>
            <p className={perfil.bio?.trim() ? undefined : 'publico-bio-vacia'}>
              {perfil.bio?.trim() || 'Este usuario todavía no escribió una descripción.'}
            </p>
          </div>

          <RedesPerfil perfil={perfil} />

          <div className="publico-stats">
            <div className="publico-stat">
              <strong>{stats.follower_count}</strong>
              <span>Seguidores</span>
            </div>
            <div className="publico-stat">
              <strong>{stats.following_count}</strong>
              <span>Siguiendo</span>
            </div>
            <div className="publico-stat">
              <strong>{stats.public_build_count}</strong>
              <span>Montajes públicos</span>
            </div>
            <div className="publico-stat">
              <strong>{stats.publication_count}</strong>
              <span>Guías publicadas</span>
            </div>
          </div>
        </section>

        {errorAccion && (
          <Aviso tipo="error" className="social-alerta">
            {errorAccion}
          </Aviso>
        )}

        <IndicePagina secciones={[
          { id: 'publico-montajes-titulo', etiqueta: 'Montajes públicos' },
          { id: 'publico-guias-titulo', etiqueta: 'Guías publicadas' },
        ]} />
        <section className="publico-seccion" aria-labelledby="publico-montajes-titulo">
          <div className="publico-seccion-cabecera">
            <h2 id="publico-montajes-titulo" className="destino-seccion" tabIndex={-1}>
              <IconoInterfaz nombre="desktop_windows" />
              Montajes públicos
              <span className="publico-contador">{stats.public_build_count}</span>
            </h2>
          </div>

          {feed.error ? (
            <div className="social-vacio social-vacio-error" role="alert">
              <span className="material-symbols-outlined" aria-hidden="true">
                error
              </span>
              <h3>No pudimos cargar los montajes</h3>
              <p>{feed.error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void feed.refresh()}
              >
                Reintentar
              </button>
            </div>
          ) : feed.loading ? (
            <div className="montajes-grid" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="montaje-card montaje-skeleton">
                  <div className="skeleton montaje-skeleton-portada" />
                  <div className="montaje-cuerpo">
                    <div className="skeleton montaje-skeleton-linea" />
                    <div className="skeleton montaje-skeleton-linea corta" />
                  </div>
                </div>
              ))}
            </div>
          ) : feed.montajes.length === 0 ? (
            <div className="social-vacio social-vacio-compacto">
              <span className="material-symbols-outlined" aria-hidden="true">
                desktop_windows
              </span>
              <h3>Todavía no publicó montajes</h3>
              <p>
                Cuando {esPropio ? 'publiques una build' : 'publique una build'}{' '}
                desde el perfil, va a aparecer acá.
              </p>
            </div>
          ) : (
            <div className="montajes-grid">
              {feed.montajes.map((montaje) => (
                <MontajeCard
                  key={montaje.build.id}
                  montaje={montaje}
                  liked={feed.likes.has(montaje.build.id)}
                  saved={feed.saves.has(montaje.build.id)}
                  ocupado={ocupadoLike === montaje.build.id}
                  onLike={() => void accionMontaje(montaje, 'like')}
                  onSave={() => void accionMontaje(montaje, 'save')}
                  onRequiereSesion={pedirSesion}
                />
              ))}
            </div>
          )}
        </section>

        <section className="publico-seccion" aria-labelledby="publico-guias-titulo">
          <div className="publico-seccion-cabecera">
            <h2 id="publico-guias-titulo" className="destino-seccion" tabIndex={-1}>
              <IconoInterfaz nombre="menu_book" />
              Guías publicadas
              <span className="publico-contador">{guias.length}</span>
            </h2>
          </div>

          {guias.length === 0 ? (
            <div className="social-vacio social-vacio-compacto">
              <span className="material-symbols-outlined" aria-hidden="true">
                menu_book
              </span>
              <h3>Todavía no publicó guías</h3>
              <p>
                Las guías y análisis publicados por este usuario van a aparecer
                en esta sección.
              </p>
            </div>
          ) : (
            <div className="guias-grid">
              {guias.map((item) => (
                <GuiaCard key={item.publicacion.id} item={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
