import { createClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import { RUTA_GOOGLE, RUTA_RECUPERACION } from './authUrl'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env')
}

export const supabase = createClient<Database>(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: (url, params) =>
      url.pathname !== RUTA_RECUPERACION &&
      url.pathname !== RUTA_GOOGLE &&
      params.type !== 'recovery' &&
      Boolean(params.access_token || params.error || params.error_description || params.error_code),
  },
})

const CLAVE_GOOGLE = 'buildsafe-oauth-google'
const VERIFICADOR_GOOGLE = `${CLAVE_GOOGLE}-code-verifier`

export async function googleHabilitado() {
  const configuracion = await fetch(new URL('/auth/v1/settings', url), {
    headers: { apikey: anonKey },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  })
  if (!configuracion.ok) throw new Error('No se pudo consultar el acceso con Google')
  const ajustes = await configuracion.json() as { external?: { google?: boolean } }
  return ajustes.external?.google === true
}

/** Persiste solo el verificador PKCE de esta pestaña durante el retorno del proveedor. */
export function crearClienteGoogle() {
  return createClient<Database>(url, anonKey, {
    auth: {
      flowType: 'pkce',
      storageKey: CLAVE_GOOGLE,
      storage: {
        getItem: (key) => key === VERIFICADOR_GOOGLE ? sessionStorage.getItem(key) : null,
        setItem: (key, value) => {
          if (key === VERIFICADOR_GOOGLE) sessionStorage.setItem(key, value)
        },
        removeItem: (key) => {
          if (key === VERIFICADOR_GOOGLE) sessionStorage.removeItem(key)
        },
      },
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

/** No persiste credenciales ni comparte sesión con la aplicación principal. */
export function crearClienteRecuperacion() {
  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'buildsafe-recuperacion-efimera',
    },
  })
}

// Elimina credenciales que pudo guardar la versión anterior; nunca la sesión normal.
if (typeof window !== 'undefined') {
  try {
    sessionStorage.removeItem('buildsafe-recuperacion-auth')
    sessionStorage.removeItem('buildsafe:recuperacion-contrasena')
  } catch {
    // Almacenamiento bloqueado: la recuperación nueva no depende de él.
  }
}

export type { Database }
