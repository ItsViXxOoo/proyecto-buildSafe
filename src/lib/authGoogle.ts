import { crearClienteGoogle, googleHabilitado, supabase } from './supabase'
import { destinoLocal, RUTA_GOOGLE } from './authUrl'

const CONTEXTO = 'buildsafe-google-contexto'
let clienteGoogle: ReturnType<typeof crearClienteGoogle> | undefined

function cliente() {
  return clienteGoogle ??= crearClienteGoogle()
}

interface RetornoGoogle {
  destino: string
  volver: '/login' | '/registro'
  correcto: boolean
}

export async function iniciarConGoogle(destino: string, volver: RetornoGoogle['volver']) {
  if (!await googleHabilitado()) return false
  sessionStorage.setItem(CONTEXTO, JSON.stringify({ destino: destinoLocal(destino), volver }))
  try {
    const { data, error } = await cliente().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: new URL(RUTA_GOOGLE, window.location.origin).href,
        queryParams: { prompt: 'select_account' },
        skipBrowserRedirect: true,
      },
    })
    if (error || !data.url) throw new Error('No pudimos abrir el acceso con Google.')
    window.location.assign(data.url)
    return true
  } catch (error) {
    sessionStorage.removeItem(CONTEXTO)
    throw error
  }
}

export async function completarGoogle(): Promise<RetornoGoogle> {
  const respuesta: RetornoGoogle = { destino: '/', volver: '/login', correcto: false }
  const parametros = new URLSearchParams(window.location.search)
  const fragmento = new URLSearchParams(window.location.hash.slice(1))
  window.history.replaceState(window.history.state, '', RUTA_GOOGLE)
  try {
    const valor = sessionStorage.getItem(CONTEXTO)
    sessionStorage.removeItem(CONTEXTO)
    if (!valor) return respuesta
    const contexto = JSON.parse(valor) as Partial<RetornoGoogle>
    respuesta.destino = destinoLocal(contexto.destino)
    respuesta.volver = contexto.volver === '/registro' ? '/registro' : '/login'
    const codigos = parametros.getAll('code')
    if (codigos.length !== 1 || !codigos[0] || parametros.has('error') || fragmento.has('error') || fragmento.has('access_token')) {
      return respuesta
    }
    const { data, error } = await cliente().auth.exchangeCodeForSession(codigos[0])
    if (error || !data.session) return respuesta
    const { access_token, refresh_token } = data.session
    const { error: errorSesion } = await supabase.auth.setSession({ access_token, refresh_token })
    respuesta.correcto = !errorSesion
    return respuesta
  } catch {
    return respuesta
  }
}
