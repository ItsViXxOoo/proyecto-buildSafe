export const RUTA_RECUPERACION = '/restablecer-contrasena'
export const RUTA_GOOGLE = '/auth/google'

export function destinoLocal(destino: unknown): string {
  if (typeof destino !== 'string' || !destino.startsWith('/')) return '/'
  try {
    const url = new URL(destino, window.location.origin)
    if (url.origin === window.location.origin && !url.pathname.startsWith('//') && url.pathname !== RUTA_GOOGLE) {
      return `${url.pathname}${url.search}${url.hash}`
    }
  } catch {
    // Los destinos inválidos vuelven a Inicio.
  }
  return '/'
}

export type CallbackRecuperacion =
  | { tipo: 'token'; tokenHash: string }
  | { tipo: 'sesion'; accessToken: string; refreshToken: string }
  | { tipo: 'invalido' }
  | { tipo: 'ausente' }

/** Recoge únicamente credenciales de recuperación, nunca las de login normal. */
export function leerCallbackRecuperacion(url: URL): CallbackRecuperacion {
  const hash = new URLSearchParams(url.hash.slice(1))
  const query = url.searchParams
  const esRecuperacion = hash.get('type') === 'recovery' || query.get('type') === 'recovery'
  if (url.pathname !== RUTA_RECUPERACION && !esRecuperacion) return { tipo: 'ausente' }
  if (['error', 'error_code', 'error_description'].some(clave => hash.has(clave) || query.has(clave))) return { tipo: 'invalido' }
  if (!esRecuperacion) return { tipo: 'ausente' }

  // No mezclar credenciales de dos ubicaciones o de dos formatos.
  const claves = ['type', 'token_hash', 'access_token', 'refresh_token']
  const contiene = (params: URLSearchParams) => claves.some(clave => params.has(clave))
  if (contiene(hash) && contiene(query)) return { tipo: 'invalido' }
  const params = contiene(hash) ? hash : query
  if (claves.some(clave => params.getAll(clave).length > 1)) return { tipo: 'invalido' }
  const tokenHash = params.get('token_hash')
  const accessToken = params.get('access_token')
  const refreshToken = params.get('refresh_token')
  if (tokenHash && !accessToken && !refreshToken) return { tipo: 'token', tokenHash }
  if (!tokenHash && accessToken && refreshToken) return { tipo: 'sesion', accessToken, refreshToken }
  return { tipo: 'invalido' }
}

function capturarCallback(): CallbackRecuperacion {
  if (typeof window === 'undefined') return { tipo: 'ausente' }
  const url = new URL(window.location.href)
  const callback = leerCallbackRecuperacion(url)
  if (callback.tipo !== 'ausente' || url.pathname === RUTA_RECUPERACION) {
    // Se ejecuta antes de montar BrowserRouter. Elimina secretos del historial
    // y corrige el destino si Supabase redirigió al inicio por error.
    window.history.replaceState(window.history.state, '', RUTA_RECUPERACION)
  }
  return callback
}

let callbackInicial = capturarCallback()

/** El enlace se consume una única vez, incluso si React monta dos veces. */
export function tomarCallbackRecuperacion(): CallbackRecuperacion {
  const callback = callbackInicial
  callbackInicial = { tipo: 'ausente' }
  return callback
}

// Abrir otro enlace en la misma pestaña puede cambiar únicamente el fragmento.
// Fuerza un documento nuevo para descartar la autorización anterior.
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    if (leerCallbackRecuperacion(new URL(window.location.href)).tipo !== 'ausente') {
      window.location.reload()
    }
  })
}
