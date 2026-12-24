import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useFocoModal } from '../lib/useFocoModal'
import { iniciales } from '../lib/iniciales'
import { fmtPrecio } from '../lib/formato'
import { supabase } from '../lib/supabase'
import { usePerfil, type DatosPerfil } from '../hooks/usePerfil'
import { useMisBuilds, type BuildResumen } from '../hooks/useMisBuilds'
import { EditarPerfilModal } from './EditarPerfilModal'
import { PublicarBuildModal } from '../components/PublicarBuildModal'

type Filtro = 'todas' | 'publicas' | 'borradores'

const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'publicas', label: 'Públicas' },
  { id: 'borradores', label: 'Borradores' },
]

const MAX_AVATAR = 5 * 1024 * 1024
const MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']

function fechaMiembro(iso: string): string {
  const texto = new Date(iso)
    .toLocaleDateString('es-CL', { month: 'short', year: 'numeric' })
    .replace('.', '')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

interface MenuBuildProps {
  resumen: BuildResumen
  abierto: boolean
  onToggle: () => void
  onCerrar: () => void
  onVisibilidad: () => void
  onEliminar: () => void
}

function MenuBuild({
  resumen,
  abierto,
  onToggle,
  onCerrar,
  onVisibilidad,
  onEliminar,
}: MenuBuildProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return

    function alPulsar(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) onCerrar()
    }
    function alTeclear(e: KeyboardEvent) {
      if (e.key === 'Escape') onCerrar()
    }

    document.addEventListener('pointerdown', alPulsar)
    document.addEventListener('keydown', alTeclear)
    return () => {
      document.removeEventListener('pointerdown', alPulsar)
      document.removeEventListener('keydown', alTeclear)
    }
  }, [abierto, onCerrar])

  return (
    <div className="perfil-menu" ref={ref}>
      <button
        type="button"
        className="perfil-menu-btn"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={`Acciones de ${resumen.build.title}`}
        onClick={onToggle}
      >
        <span className="material-symbols-outlined">more_vert</span>
      </button>

      {abierto && (
        <div className="perfil-menu-lista" role="menu">
          <button
            type="button"
            role="menuitem"
            className="perfil-menu-item"
            onClick={onVisibilidad}
          >
            <span className="material-symbols-outlined">
              {resumen.build.is_public ? 'visibility_off' : 'public'}
            </span>
            {resumen.build.is_public ? 'Hacer privada' : 'Hacer pública'}
          </button>
          <Link
            to={`/builder-avanzado?build=${resumen.build.id}`}
            role="menuitem"
            className="perfil-menu-item"
            onClick={onCerrar}
          >
            <span className="material-symbols-outlined">edit</span>
            Continuar editando
          </Link>
          <button
            type="button"
            role="menuitem"
            className="perfil-menu-item peligro"
            onClick={onEliminar}
          >
            <span className="material-symbols-outlined">delete</span>
            Eliminar build
          </button>
        </div>
      )}
    </div>
  )
}

export function PerfilPage() {
  const { user, showToast } = useAuth()
  const {
    perfil,
    loading: perfilLoading,
    error: perfilError,
    refresh: refreshPerfil,
    updatePerfil,
    uploadAvatar,
  } = usePerfil()
  const {
    builds,
    loading: buildsLoading,
    error: buildsError,
    refresh: refreshBuilds,
    setBuildPublic,
    deleteBuild,
  } = useMisBuilds()

  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [editando, setEditando] = useState(false)
  const [guardandoPerfil, setGuardandoPerfil] = useState(false)
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null)
  const [subiendoAvatar, setSubiendoAvatar] = useState(false)
  const [menuAbierto, setMenuAbierto] = useState<string | null>(null)
  const [porEliminar, setPorEliminar] = useState<BuildResumen | null>(null)
  const [porPublicar, setPorPublicar] = useState<BuildResumen | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const inputAvatar = useRef<HTMLInputElement>(null)
  const refEliminar = useRef<HTMLDivElement>(null)
  useFocoModal(Boolean(porEliminar), refEliminar, () => {
    if (!eliminando) setPorEliminar(null)
  })

  const stats = useMemo(() => {
    const publicas = builds.filter((b) => b.build.is_public).length
    const borradores = builds.filter(
      (b) => b.build.status === 'draft' && !b.build.is_public,
    ).length
    const piezas = builds.reduce((total, b) => total + b.piezas, 0)
    return { publicas, guardadas: builds.length, borradores, piezas }
  }, [builds])

  const filtradas = useMemo(
    () =>
      builds.filter((fila) => {
        if (filtro === 'publicas') return fila.build.is_public
        if (filtro === 'borradores') {
          return fila.build.status === 'draft' && !fila.build.is_public
        }
        return true
      }),
    [builds, filtro],
  )

  if (!user) {
    return <Navigate to="/login" state={{ from: '/perfil' }} replace />
  }

  const cargando = perfilLoading || buildsLoading
  const bio = perfil?.bio?.trim()
  const nombreVisible = perfil?.full_name?.trim() || perfil?.username || ''

  async function cerrarSesion() {
    try {
      await supabase.auth.signOut()
    } catch {
      setErrorAccion('No pudimos cerrar sesión. Intenta de nuevo.')
    }
  }

  async function guardarPerfil(datos: DatosPerfil, archivo: File | null) {
    setGuardandoPerfil(true)
    setErrorPerfil(null)
    try {
      await updatePerfil(datos)
      if (archivo) {
        try {
          await uploadAvatar(archivo)
        } catch (e) {
          setErrorPerfil(
            `El perfil se guardó, pero no pudimos subir la foto: ${
              e instanceof Error ? e.message : String(e)
            }`,
          )
          return
        }
      }
      setEditando(false)
      showToast('Perfil actualizado')
    } catch (e) {
      const error = e as { code?: string; message?: string }
      if (error.code === '23505') {
        setErrorPerfil('Ese nombre de usuario ya está en uso. Probá con otro.')
      } else {
        setErrorPerfil(error.message ?? String(e))
      }
    } finally {
      setGuardandoPerfil(false)
    }
  }

  async function cambiarAvatar(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    setErrorAccion(null)
    if (!MIMES.includes(archivo.type)) {
      setErrorAccion('Formato no permitido. Usa PNG, JPG, WebP o AVIF.')
      return
    }
    if (archivo.size > MAX_AVATAR) {
      setErrorAccion('La imagen supera los 5 MB.')
      return
    }

    setSubiendoAvatar(true)
    try {
      await uploadAvatar(archivo)
      showToast('Foto de perfil actualizada')
    } catch (err) {
      setErrorAccion(
        `No pudimos actualizar la foto: ${err instanceof Error ? err.message : String(err)}`,
      )
    } finally {
      setSubiendoAvatar(false)
    }
  }

  async function alternarVisibilidad(resumen: BuildResumen) {
    setMenuAbierto(null)
    setErrorAccion(null)
    if (!resumen.build.is_public) {
      setPorPublicar(resumen)
      return
    }
    try {
      await setBuildPublic(resumen.build.id, false)
      showToast('Build marcada como privada')
    } catch (e) {
      setErrorAccion(
        `No pudimos cambiar la visibilidad: ${e instanceof Error ? e.message : String(e)}`,
      )
    }
  }

  async function publicarBuild(datos: { purpose: string; coverUrl: string | null }) {
    if (!porPublicar) return
    await setBuildPublic(porPublicar.build.id, true, {
      purpose: datos.purpose,
      coverUrl: datos.coverUrl,
    })
    setPorPublicar(null)
    showToast('Montaje publicado')
  }

  async function confirmarEliminar() {
    if (!porEliminar) return
    setEliminando(true)
    setErrorEliminar(null)
    try {
      await deleteBuild(porEliminar.build.id)
      setPorEliminar(null)
      showToast('Build eliminada')
    } catch (e) {
      setErrorEliminar(
        `No pudimos eliminar la build: ${e instanceof Error ? e.message : String(e)}`,
      )
    } finally {
      setEliminando(false)
    }
  }

  return (
    <div className="perfil-page">
      <div className="container perfil-container">
        {cargando && !perfil ? (
          <div className="perfil-skeleton-hero" aria-hidden="true" />
        ) : perfilError || !perfil ? (
          <div className="perfil-error">
            <span className="material-symbols-outlined">error</span>
            <div>
              <h1>No pudimos cargar tu perfil</h1>
              <p>{perfilError ?? 'Volvé a intentarlo en unos segundos.'}</p>
              <button type="button" className="btn btn-ghost" onClick={refreshPerfil}>
                Reintentar
              </button>
            </div>
          </div>
        ) : (
          <section className="perfil-hero">
            <span className="perfil-hero-glow" aria-hidden="true" />

            <div className="perfil-identidad">
              <input
                ref={inputAvatar}
                type="file"
                accept={MIMES.join(',')}
                className="perfil-file-input"
                onChange={cambiarAvatar}
                tabIndex={-1}
                aria-hidden="true"
              />
              <div className="perfil-avatar-wrap">
                <button
                  type="button"
                  className="perfil-avatar"
                  onClick={() => inputAvatar.current?.click()}
                  aria-label="Cambiar foto de perfil"
                  disabled={subiendoAvatar}
                >
                  <span className="perfil-avatar-foto">
                    {perfil.avatar_url ? (
                      <img src={perfil.avatar_url} alt={`Foto de ${nombreVisible}`} />
                    ) : (
                      <span className="perfil-avatar-iniciales">
                        {iniciales(perfil.full_name, perfil.username)}
                      </span>
                    )}
                  </span>
                  <span className="perfil-avatar-camara" aria-hidden="true">
                    <span
                      className={`material-symbols-outlined${
                        subiendoAvatar ? ' icon-spin' : ''
                      }`}
                    >
                      {subiendoAvatar ? 'autorenew' : 'photo_camera'}
                    </span>
                  </span>
                </button>
              </div>

              <div className="perfil-identidad-texto">
                <h1>{nombreVisible}</h1>
                <p className="perfil-username">@{perfil.username}</p>
                <p className="perfil-miembro">
                  Miembro desde {fechaMiembro(perfil.created_at)}
                </p>
              </div>

              <div className="perfil-hero-acciones">
                <Link to={`/perfil/${perfil.username}`} className="btn btn-ghost">
                  <span className="material-symbols-outlined">public</span>
                  Ver perfil público
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setErrorPerfil(null)
                    setEditando(true)
                  }}
                >
                  <span className="material-symbols-outlined">edit</span>
                  Editar perfil
                </button>
                <button
                  type="button"
                  className="btn btn-ghost perfil-btn-salir"
                  onClick={cerrarSesion}
                >
                  <span className="material-symbols-outlined">logout</span>
                  Cerrar sesión
                </button>
              </div>
            </div>

            <div className="perfil-panel">
              <div className="perfil-bio">
                <div className="perfil-bio-head">
                  <h2>Sobre mí</h2>
                  <button
                    type="button"
                    className="perfil-bio-editar"
                    onClick={() => {
                      setErrorPerfil(null)
                      setEditando(true)
                    }}
                    aria-label="Editar bio"
                  >
                    <span className="material-symbols-outlined">edit</span>
                  </button>
                </div>
                <p className={bio ? undefined : 'perfil-bio-vacia'}>
                  {bio ||
                    'Contá qué buscás en tu próxima PC, qué armaste o qué te gusta del hardware.'}
                </p>
              </div>

              <div className="perfil-stats" aria-busy={buildsLoading}>
                <div className="perfil-stat">
                  {buildsLoading ? (
                    <span className="skeleton perfil-stat-skeleton" aria-hidden="true" />
                  ) : (
                    <span className="perfil-stat-valor primario">{stats.publicas}</span>
                  )}
                  <span className="perfil-stat-label">Builds publicadas</span>
                </div>
                <div className="perfil-stat">
                  {buildsLoading ? (
                    <span className="skeleton perfil-stat-skeleton" aria-hidden="true" />
                  ) : (
                    <span className="perfil-stat-valor">{stats.guardadas}</span>
                  )}
                  <span className="perfil-stat-label">Builds guardadas</span>
                </div>
                <div className="perfil-stat">
                  {buildsLoading ? (
                    <span className="skeleton perfil-stat-skeleton" aria-hidden="true" />
                  ) : (
                    <span className="perfil-stat-valor">{stats.borradores}</span>
                  )}
                  <span className="perfil-stat-label">Borradores</span>
                </div>
                <div className="perfil-stat acento">
                  <span className="perfil-stat-icono material-symbols-outlined" aria-hidden="true">
                    memory
                  </span>
                  {buildsLoading ? (
                    <span className="skeleton perfil-stat-skeleton" aria-hidden="true" />
                  ) : (
                    <span className="perfil-stat-valor">{stats.piezas}</span>
                  )}
                  <span className="perfil-stat-label">Piezas totales</span>
                </div>
              </div>

              <div className="perfil-hero-cta">
                <Link to="/builder" className="btn btn-primary">
                  <span className="material-symbols-outlined">add_circle</span>
                  Crear nueva build
                </Link>
              </div>
            </div>
          </section>
        )}

        {errorAccion && (
          <div className="perfil-alerta" role="alert">
            <span className="material-symbols-outlined">error</span>
            <p>{errorAccion}</p>
            <button
              type="button"
              className="perfil-alerta-cerrar"
              onClick={() => setErrorAccion(null)}
              aria-label="Cerrar aviso"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        )}

        <section className="perfil-builds">
          <div className="perfil-barra">
            <nav className="perfil-tabs" aria-label="Secciones del perfil">
              <Link
                to="/perfil"
                className="perfil-tab activo"
                aria-current="page"
              >
                Mis builds
              </Link>
              <Link to="/guias/mias" className="perfil-tab">
                <span className="material-symbols-outlined" aria-hidden="true">
                  menu_book
                </span>
                Mis guías
              </Link>
              <Link to="/montajes?tab=guardados" className="perfil-tab">
                <span className="material-symbols-outlined" aria-hidden="true">
                  bookmark
                </span>
                Favoritos
              </Link>
            </nav>

            <div className="perfil-filtros" role="group" aria-label="Filtrar builds">
              {FILTROS.map((item) => {
                const total =
                  item.id === 'publicas'
                    ? stats.publicas
                    : item.id === 'borradores'
                      ? stats.borradores
                      : stats.guardadas
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`perfil-filtro${filtro === item.id ? ' activo' : ''}`}
                    aria-pressed={filtro === item.id}
                    onClick={() => setFiltro(item.id)}
                  >
                    {item.label}
                    {buildsLoading ? (
                      <span
                        className="skeleton perfil-filtro-skeleton"
                        aria-hidden="true"
                      />
                    ) : (
                      <span>{total}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {buildsError ? (
            <div className="perfil-error">
              <span className="material-symbols-outlined">error</span>
              <div>
                <h2>No pudimos cargar tus builds</h2>
                <p>{buildsError}</p>
                <button type="button" className="btn btn-ghost" onClick={refreshBuilds}>
                  Reintentar
                </button>
              </div>
            </div>
          ) : buildsLoading ? (
            <div className="perfil-grid" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="perfil-skeleton-card" />
              ))}
            </div>
          ) : builds.length === 0 ? (
            <div className="perfil-vacio">
              <span className="material-symbols-outlined">inventory_2</span>
              <h2>Todavía no guardaste ninguna build</h2>
              <p>
                Armá tu primera PC en el Modo Avanzado o dejate guiar por el Modo
                Rápido y guardala para verla acá.
              </p>
              <div className="perfil-vacio-acciones">
                <Link to="/builder-avanzado" className="btn btn-primary">
                  Ir al Modo Avanzado
                </Link>
                <Link to="/builder-rapido/presupuesto" className="btn btn-ghost">
                  Probar el Modo Rápido
                </Link>
              </div>
            </div>
          ) : filtradas.length === 0 ? (
            <div className="perfil-vacio">
              <span className="material-symbols-outlined">filter_alt_off</span>
              <h2>No hay builds con este filtro</h2>
              <p>Probá con “Todas” para ver el resto de tus builds.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFiltro('todas')}
              >
                Ver todas
              </button>
            </div>
          ) : (
            <div className="perfil-grid">
              {filtradas.map((fila) => {
                const enlaceEditar = `/builder-avanzado?build=${fila.build.id}`
                return (
                  <article
                    className={`perfil-build-card${
                      menuAbierto === fila.build.id ? ' menu-abierto' : ''
                    }`}
                    key={fila.build.id}
                  >
                    <Link
                      to={enlaceEditar}
                      className="perfil-portada"
                      aria-label={`Continuar editando ${fila.build.title}`}
                    >
                      <span className="perfil-portada-vacia" aria-hidden="true">
                        <span className="material-symbols-outlined">memory</span>
                      </span>
                      {fila.portada && (
                        <img
                          src={fila.portada}
                          alt=""
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      )}
                      <span
                        className={`perfil-pill ${
                          fila.build.is_public ? 'publica' : 'borrador'
                        }`}
                      >
                        {fila.build.is_public
                          ? 'Pública'
                          : fila.build.status === 'draft'
                            ? 'Borrador'
                            : 'Privada'}
                      </span>
                    </Link>

                    <div className="perfil-build-cuerpo">
                      <div className="perfil-build-cabecera">
                        <h3>
                          <Link to={enlaceEditar}>{fila.build.title}</Link>
                        </h3>
                        <MenuBuild
                          resumen={fila}
                          abierto={menuAbierto === fila.build.id}
                          onToggle={() =>
                            setMenuAbierto((prev) =>
                              prev === fila.build.id ? null : fila.build.id,
                            )
                          }
                          onCerrar={() => setMenuAbierto(null)}
                          onVisibilidad={() => alternarVisibilidad(fila)}
                          onEliminar={() => {
                            setMenuAbierto(null)
                            setErrorEliminar(null)
                            setPorEliminar(fila)
                          }}
                        />
                      </div>

                      {fila.build.description && (
                        <p className="perfil-build-descripcion">
                          {fila.build.description}
                        </p>
                      )}

                      {fila.chips.length > 0 && (
                        <div className="perfil-chips">
                          {fila.chips.map((chip, i) => (
                            <span key={`${chip}-${i}`}>{chip}</span>
                          ))}
                        </div>
                      )}

                      <div className="perfil-build-pie">
                        <div className="perfil-build-datos">
                          <strong>{fmtPrecio(fila.precio)}</strong>
                          <span>
                            {fila.piezas} {fila.piezas === 1 ? 'pieza' : 'piezas'} ·{' '}
                            {fila.actualizadaHace}
                          </span>
                        </div>
                        <Link to={enlaceEditar} className="perfil-continuar">
                          Continuar editando
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {editando && perfil && (
        <EditarPerfilModal
          perfil={perfil}
          guardando={guardandoPerfil}
          error={errorPerfil}
          onCerrar={() => {
            if (!guardandoPerfil) setEditando(false)
          }}
          onGuardar={guardarPerfil}
        />
      )}

      {porPublicar && user && (
        <PublicarBuildModal
          build={porPublicar}
          userId={user.id}
          onCerrar={() => setPorPublicar(null)}
          onPublicar={publicarBuild}
        />
      )}

      {porEliminar && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eliminar-build-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget && !eliminando) setPorEliminar(null)
          }}
        >
          <div className="modal-card perfil-modal-eliminar" ref={refEliminar} tabIndex={-1}>
            <div className="modal-header">
              <div>
                <h3 id="eliminar-build-titulo">Eliminar build</h3>
                <p>Esta acción no se puede deshacer.</p>
              </div>
              <button
                type="button"
                className="modal-cerrar"
                onClick={() => setPorEliminar(null)}
                aria-label="Cerrar"
                disabled={eliminando}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="perfil-modal-eliminar-body">
              <p>
                ¿Seguro que querés eliminar <strong>{porEliminar.build.title}</strong> y
                todas sus piezas?
              </p>
              {errorEliminar && (
                <div className="form-error" role="alert">
                  {errorEliminar}
                </div>
              )}
            </div>
            <div className="perfil-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setPorEliminar(null)}
                disabled={eliminando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn perfil-btn-peligro"
                onClick={confirmarEliminar}
                disabled={eliminando}
              >
                {eliminando ? (
                  <>
                    <span className="material-symbols-outlined icon-spin">autorenew</span>
                    Eliminando...
                  </>
                ) : (
                  'Eliminar'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
