import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { AuthContext } from './auth-context'
import { Aviso, type TipoAviso } from '../components/Aviso'

const DURACION_MINIMA_CIERRE_MS = 600
const DURACION_SALIDA_OVERLAY_MS = 180
const DURACION_SALIDA_REDUCIDA_MS = 80
const DURACION_AVISO_EXITO_MS = 6000

type FaseOverlay = 'oculto' | 'visible' | 'saliendo'

function esperar(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function prefiereMovimientoReducido(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<null | Awaited<
    ReturnType<typeof supabase.auth.getSession>
  >['data']['session']>(null)
  const [loading, setLoading] = useState(true)
  const [aviso, setAviso] = useState<{ mensaje: string; tipo: TipoAviso } | null>(null)
  const [faseOverlay, setFaseOverlay] = useState<FaseOverlay>('oculto')
  const cerrandoSesionRef = useRef(false)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const cerrarAviso = useCallback(() => {
    clearTimeout(toastTimerRef.current)
    setAviso(null)
  }, [])

  const showToast = useCallback((mensaje: string, tipo: TipoAviso = 'exito') => {
    clearTimeout(toastTimerRef.current)
    setAviso({ mensaje, tipo })
    if (tipo === 'exito') {
      toastTimerRef.current = setTimeout(cerrarAviso, DURACION_AVISO_EXITO_MS)
    }
  }, [cerrarAviso])

  useEffect(() => () => clearTimeout(toastTimerRef.current), [])

  const cerrarSesion = useCallback(async () => {
    if (cerrandoSesionRef.current) return
    cerrandoSesionRef.current = true
    setFaseOverlay('visible')
    cerrarAviso()

    const inicio = performance.now()
    let errorCierre: unknown = null

    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) errorCierre = error
    } catch (error) {
      errorCierre = error
    }

    const transcurrido = performance.now() - inicio
    const restanteVisible = DURACION_MINIMA_CIERRE_MS - transcurrido
    if (restanteVisible > 0) await esperar(restanteVisible)

    setFaseOverlay('saliendo')
    await esperar(
      prefiereMovimientoReducido()
        ? DURACION_SALIDA_REDUCIDA_MS
        : DURACION_SALIDA_OVERLAY_MS,
    )

    setFaseOverlay('oculto')
    cerrandoSesionRef.current = false

    if (errorCierre) {
      showToast('No se pudo cerrar sesión. Intentá de nuevo.', 'error')
      return
    }
    showToast('Cerraste sesión correctamente')
  }, [cerrarAviso, showToast])

  const overlayVisible = faseOverlay !== 'oculto'

  useEffect(() => {
    if (!overlayVisible) return

    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflowAnterior
    }
  }, [overlayVisible])

  useEffect(() => {
    let stale = false

    void supabase.auth.getSession().then(({ data }) => {
      if (stale) return
      setSession(data.session)
      setLoading(false)
    }).catch(() => {
      if (!stale) setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      if (stale) return
      setSession(next)
      setLoading(false)
    })

    return () => {
      stale = true
      subscription.unsubscribe()
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        showToast,
        cerrandoSesion: overlayVisible,
        cerrarSesion,
      }}
    >
      <div className="auth-layout-content" inert={overlayVisible}>
        {children}
      </div>
      <div className="aviso-anuncio" role="status" aria-atomic="true">
        {aviso?.tipo !== 'error' ? aviso?.mensaje : null}
      </div>
      <div className="aviso-anuncio" role="alert" aria-atomic="true">
        {aviso?.tipo === 'error' ? aviso.mensaje : null}
      </div>
      {aviso && (
        <Aviso
          tipo={aviso.tipo}
          className="aviso-flotante"
          anunciar={false}
          onCerrar={cerrarAviso}
        >
          {aviso.mensaje}
        </Aviso>
      )}
      {overlayVisible && (
        <div
          className={`logout-overlay${
            faseOverlay === 'saliendo' ? ' saliendo' : ''
          }`}
          role="status"
          aria-live="assertive"
          aria-busy="true"
        >
          <div className="logout-card">
            <span className="logout-card-icon" aria-hidden="true">
              <span className="material-symbols-outlined">logout</span>
            </span>
            <p>Cerrando sesión…</p>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  )
}
