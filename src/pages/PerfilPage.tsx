import { Aviso } from '../components/Aviso'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { AyudaContextual } from '../components/AyudaContextual'
import { MontajePortada } from '../components/MontajePortada'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { RedesPerfil } from '../components/RedesPerfil'
import { REDES_PERFIL } from '../lib/redesPerfil'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useFocoModal } from '../lib/useFocoModal'
import { iniciales } from '../lib/iniciales'
import { fmtPrecio } from '../lib/formato'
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
        <IconoInterfaz nombre="more_vert" />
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
            {resumen.build.is_public ? 'Dejar de publicar' : 'Publicar montaje'}
          </button>
          <Link
            to={`/builder-avanzado?build=${resumen.build.id}`}
            role="menuitem"
            className="perfil-menu-item"
            onClick={onCerrar}
          >
            <span className="material-symbols-outlined">edit</span>
            Editar
          </Link>
          <button
            type="button"
            role="menuitem"
            className="perfil-menu-item peligro"
            onClick={onEliminar}
          >
            <span className="material-symbols-outlined">delete</span>
            Eliminar configuración
          </button>
        </div>
      )}
    </div>
  )
}

export function PerfilPage() {
  const { user, showToast, cerrarSesion, cerrandoSesion } = useAuth()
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

  const [params, setParams] = useSearchParams()
  const filtro = FILTROS.find((opcion) => opcion.id === params.get('vista'))?.id ?? 'todas'
  function setFiltro(siguiente: Filtro) {
    setParams(siguiente === 'todas' ? {} : { vista: siguiente })
  }
  const [editando, setEditando] = useState(false)
  const [guardandoPerfil, setGuardandoPerfil] = useState(false)
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null)
  const [menuAbierto, setMenuAbierto] = useState<string | null>(null)
  const [porEliminar, setPorEliminar] = useState<BuildResumen | null>(null)
  const [porPublicar, setPorPublicar] = useState<BuildResumen | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const refEliminar = useRef<HTMLDivElement>(null)
  useFocoModal(Boolean(porEliminar), refEliminar, () => {
    if (!eliminando) setPorEliminar(null)
  })

  const stats = useMemo(() => {
    const publicas = builds.filter((b) => b.build.is_public).length
    const borradores = builds.filter(
      (b) => b.build.status === 'draft' && !b.build.is_public,
    ).length
    return { publicas, total: builds.length, borradores }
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

  if (!user) return null
  const bio = perfil?.bio?.trim()
  const nombreVisible = perfil?.full_name?.trim() || perfil?.username || ''

  async function guardarPerfil(datos: DatosPerfil, archivo: File | null) {
    setGuardandoPerfil(true)
    setErrorPerfil(null)
    const hayCambios = datos.full_name !== (perfil?.full_name ?? '') ||
      datos.username !== perfil?.username || datos.bio !== (perfil?.bio ?? '') ||
      REDES_PERFIL.some(({ campo }) => datos.redes[campo] !== (perfil?.[campo] ?? null))
    try {
      if (hayCambios) await updatePerfil(datos)
      if (archivo) {
        try {
          await uploadAvatar(archivo)
        } catch (e) {
          const mensaje = e instanceof Error ? e.message : 'No pudimos actualizar tu foto de perfil.'
          setErrorPerfil(hayCambios ? `Guardamos los demás cambios de tu perfil. ${mensaje}` : mensaje)
          return
        }
      }
      setEditando(false)
      if (archivo && !hayCambios) showToast('Foto de perfil actualizada')
      else if (hayCambios) showToast('Perfil actualizado')
    } catch (e) {
      const error = e as { code?: string; message?: string }
      if (error.code === '23505') {
        setErrorPerfil('Ese nombre de usuario ya está en uso. Prueba con otro.')
      } else {
        setErrorPerfil('No pudimos guardar los cambios de tu perfil. Vuelve a intentarlo.')
      }
    } finally {
      setGuardandoPerfil(false)
    }
  }

  function abrirEditorPerfil() {
    setErrorPerfil(null)
    setEditando(true)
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
      showToast('La configuración ahora es privada')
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
      showToast('Configuración eliminada')
    } catch (e) {
      setErrorEliminar(
        `No pudimos eliminar la configuración: ${e instanceof Error ? e.message : String(e)}`,
      )
    } finally {
      setEliminando(false)
    }
  }

  return (
    <>
      <CabeceraPagina
        icono="desktop_windows"
        titulo="Mis configuraciones"
        descripcion="Encuentra y edita las PC que guardaste desde el Modo Rápido o el Modo Avanzado."
        acciones={(
          <Link to="/builder" className="btn btn-primary">
            <span className="material-symbols-outlined" aria-hidden="true">add</span>
            Armar una PC
          </Link>
        )}
      />
      <AyudaContextual titulo="¿Cómo comparto una configuración?">
        <p>Usa «Publicar montaje» en el menú de la tarjeta para mostrar las piezas en la comunidad. Puedes volver a hacerla privada desde el mismo menú.</p>
      </AyudaContextual>
      <div className="perfil-contenido">
        {perfilLoading && !perfilError && !perfil ? (
          <div className="perfil-skeleton-hero" aria-hidden="true" />
        ) : perfilError || !perfil ? (
          <div className="perfil-error" role="alert">
            <span className="material-symbols-outlined">error</span>
            <div>
              <h2>No pudimos cargar tu perfil</h2>
              <p>{perfilError ?? 'Vuelve a intentarlo en unos segundos.'}</p>
              <button type="button" className="btn btn-ghost" onClick={refreshPerfil}>
                Reintentar
              </button>
            </div>
          </div>
        ) : (
          <section className="perfil-hero">
            <span className="perfil-hero-glow" aria-hidden="true" />

            <div className="perfil-identidad">
              <div className="perfil-avatar-wrap">
                <button
                  type="button"
                  className="perfil-avatar"
                  onClick={abrirEditorPerfil}
                  aria-label="Cambiar foto de perfil"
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
                    <span className="material-symbols-outlined">photo_camera</span>
                  </span>
                </button>
              </div>

              <div className="perfil-identidad-texto">
                <h2>{nombreVisible}</h2>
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
                  onClick={abrirEditorPerfil}
                >
                  <span className="material-symbols-outlined">edit</span>
                  Editar perfil
                </button>
                <button
                  type="button"
                  className="btn btn-ghost perfil-btn-salir"
                  onClick={cerrarSesion}
                  disabled={cerrandoSesion}
                >
                  <span className="material-symbols-outlined">logout</span>
                  Cerrar sesión
                </button>
              </div>
            </div>

            {bio && <p className="perfil-bio">{bio}</p>}
            <RedesPerfil perfil={perfil} />
          </section>
        )}

        {errorAccion && (
          <Aviso tipo="error" className="social-alerta" onCerrar={() => setErrorAccion(null)}>
            {errorAccion}
          </Aviso>
        )}

        <section className="perfil-builds" aria-label="Tus configuraciones guardadas">
          <div className="perfil-barra">
            <div className="perfil-filtros" role="group" aria-label="Filtrar configuraciones">
              {FILTROS.map((item) => {
                const total =
                  item.id === 'publicas'
                    ? stats.publicas
                    : item.id === 'borradores'
                      ? stats.borradores
                      : stats.total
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
            <div className="perfil-error" role="alert">
              <span className="material-symbols-outlined">error</span>
              <div>
                <h2>No pudimos cargar tus configuraciones</h2>
                <p>{buildsError}</p>
                <button type="button" className="btn btn-ghost" onClick={refreshBuilds}>
                  Reintentar
                </button>
              </div>
            </div>
          ) : buildsLoading ? (
            <div className="montajes-grid" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="perfil-skeleton-card" />
              ))}
            </div>
          ) : builds.length === 0 ? (
            <div className="social-vacio">
              <span className="material-symbols-outlined">inventory_2</span>
              <h2>Todavía no tienes configuraciones</h2>
              <p>
                Elige un modo de armado y guarda tu primera configuración para poder editarla más adelante.
              </p>
            </div>
          ) : filtradas.length === 0 ? (
            <div className="social-vacio">
              <span className="material-symbols-outlined">filter_alt_off</span>
              <h2>No hay configuraciones con este filtro</h2>
              <p>Selecciona «Todas» para ver tus otras configuraciones.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFiltro('todas')}
              >
                Ver todas
              </button>
            </div>
          ) : (
            <div className="montajes-grid">
              {filtradas.map((fila) => {
                const enlaceEditar = `/builder-avanzado?build=${fila.build.id}`
                return (
                  <article
                    className={`montaje-card perfil-build-card${
                      menuAbierto === fila.build.id ? ' menu-abierto' : ''
                    }`}
                    key={fila.build.id}
                  >
                    <MontajePortada
                      to={enlaceEditar}
                      label={`Editar ${fila.build.title}`}
                      imagen={fila.portada}
                    >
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
                    </MontajePortada>

                    <div className="montaje-cuerpo">
                      <div className="montaje-cabecera perfil-build-cabecera">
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
                        <p className="montaje-descripcion">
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

                      <div className="montaje-pie perfil-build-pie">
                        <div className="perfil-build-datos">
                          <strong>{fmtPrecio(fila.precio)}</strong>
                          <span>
                            {fila.piezas} {fila.piezas === 1 ? 'pieza' : 'piezas'} ·{' '}
                            {fila.actualizadaHace}
                          </span>
                        </div>
                        <Link to={enlaceEditar} className="perfil-continuar">
                          Editar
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
                <h3 id="eliminar-build-titulo">Eliminar configuración</h3>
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
                ¿Seguro que quieres eliminar <strong>{porEliminar.build.title}</strong> y
                todas sus piezas?
              </p>
              {errorEliminar && (
                <Aviso tipo="error">
                  {errorEliminar}
                </Aviso>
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
    </>
  )
}
