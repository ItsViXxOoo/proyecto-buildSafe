import type { Session } from '@supabase/supabase-js'
import { tomarCallbackRecuperacion } from './authUrl'
import { crearClienteRecuperacion, supabase } from './supabase'

export const RECOVERY_DURACION_MS = 10 * 60 * 1000

type Cliente = ReturnType<typeof crearClienteRecuperacion>
type Recuperacion = {
  cliente: Cliente
  usuarioId: string
  email: string | null
  expiraEn: number
}
type Resultado = { estado: 'listo'; recuperacion: Recuperacion } | { estado: 'invalido' | 'expirado' }

/** El JWT se valida en Supabase; sus tiempos solo limitan la ventana de la UI. */
export function vencimientoRecuperacion(token: string, ahora = Date.now()): number | null {
  try {
    const segmento = token.split('.')[1]
    if (!segmento) return null
    const payload = JSON.parse(atob(segmento.replace(/-/g, '+').replace(/_/g, '/')))
    const { iat, exp } = payload
    if (!Number.isFinite(iat) || !Number.isFinite(exp) || iat <= 0 || exp <= iat || iat * 1000 > ahora + 60_000) return null
    return Math.min(iat * 1000 + RECOVERY_DURACION_MS, exp * 1000)
  } catch {
    return null
  }
}

let inicializacion: Promise<Resultado> | null = null
let activa: Recuperacion | null = null
let generacion = 0

async function validar(): Promise<Resultado> {
  const callback = tomarCallbackRecuperacion()
  if (callback.tipo === 'ausente' || callback.tipo === 'invalido') return { estado: 'invalido' }
  // Un enlace implícito vencido no debe renovarse con su refresh token.
  if (callback.tipo === 'sesion') {
    const limite = vencimientoRecuperacion(callback.accessToken)
    if (limite === null) return { estado: 'invalido' }
    if (limite <= Date.now()) return { estado: 'expirado' }
  }

  const cliente = crearClienteRecuperacion()
  const intento = generacion
  try {
    const { data, error } = callback.tipo === 'token'
      ? await cliente.auth.verifyOtp({ token_hash: callback.tokenHash, type: 'recovery' })
      : await cliente.auth.setSession({ access_token: callback.accessToken, refresh_token: callback.refreshToken })
    const session: Session | null = data.session
    if (error || !session ||
        (callback.tipo === 'sesion' && session.access_token !== callback.accessToken)) {
      return { estado: 'invalido' }
    }

    // No confiar en los datos de URL o almacenamiento: confirmar la cuenta en Auth.
    const { data: usuario, error: errorUsuario } = await cliente.auth.getUser(session.access_token)
    if (errorUsuario || !usuario.user || usuario.user.id !== session.user.id) return { estado: 'invalido' }

    const expiraEn = vencimientoRecuperacion(session.access_token)
    if (expiraEn === null) return { estado: 'invalido' }
    if (expiraEn <= Date.now()) return { estado: 'expirado' }
    if (intento !== generacion) return { estado: 'invalido' }
    activa = { cliente, usuarioId: usuario.user.id, email: usuario.user.email ?? null, expiraEn }
    return { estado: 'listo', recuperacion: activa }
  } catch {
    return { estado: 'invalido' }
  } finally {
    if (activa?.cliente !== cliente) {
      void cliente.auth.signOut({ scope: 'local' }).catch(() => undefined)
    }
  }
}

/** Comparte la verificación durante el doble montaje de StrictMode, no entre enlaces. */
export function iniciarRecuperacion(): Promise<Resultado> {
  inicializacion ??= validar()
  return inicializacion
}

export function cancelarRecuperacion() {
  generacion++
  const recuperacion = activa
  activa = null
  inicializacion = null
  if (recuperacion) void recuperacion.cliente.auth.signOut({ scope: 'local' }).catch(() => undefined)
}

export async function guardarNuevaContrasena(password: string) {
  const recuperacion = activa
  if (!recuperacion || recuperacion.expiraEn <= Date.now()) return { estado: 'expirado' as const }

  const { data, error } = await recuperacion.cliente.auth.updateUser({ password })
  if (error) return { estado: 'error' as const, error }
  if (data.user?.id !== recuperacion.usuarioId) return { estado: 'invalido' as const }

  // Revocar las sesiones de la cuenta recuperada y obligar a iniciar sesión de nuevo.
  activa = null
  inicializacion = null
  let revocacionCompleta = true
  try {
    const { error: errorCierre } = await recuperacion.cliente.auth.signOut({ scope: 'global' })
    if (errorCierre) {
      revocacionCompleta = false
      await recuperacion.cliente.auth.signOut({ scope: 'local' })
    }
  } catch {
    revocacionCompleta = false
    await recuperacion.cliente.auth.signOut({ scope: 'local' }).catch(() => undefined)
  }
  try {
    const { error: errorCierre } = await supabase.auth.signOut({ scope: 'local' })
    if (errorCierre) revocacionCompleta = false
  } catch {
    revocacionCompleta = false
  }
  return { estado: 'listo' as const, revocacionCompleta }
}
