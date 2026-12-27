import { createClient } from 'npm:@supabase/supabase-js@2.117.0'
import jpeg from 'npm:jpeg-js@0.4.4'

const MAX_BYTES = 512 * 1024
const MAX_LADO = 512
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function responder(status: number, body: object) {
  return Response.json(body, { status, headers: cors })
}

async function leerImagen(req: Request) {
  const reader = req.body?.getReader()
  if (!reader) throw new Error('Imagen vacía')
  const buffer = new Uint8Array(MAX_BYTES)
  let total = 0
  try {
    for (;;) {
      const parte = await reader.read()
      if (parte.done) break
      if (total + parte.value.length > MAX_BYTES) throw new Error('Imagen demasiado grande')
      buffer.set(parte.value, total)
      total += parte.value.length
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
  const imagen = jpeg.decode(buffer.subarray(0, total), {
    useTArray: true,
    maxResolutionInMP: 1,
    maxMemoryUsageInMB: 24,
    tolerantDecoding: false,
  })
  if (imagen.width < 1 || imagen.height < 1 || imagen.width > MAX_LADO || imagen.height > MAX_LADO) {
    throw new Error('Dimensiones fuera del límite')
  }
  return jpeg.encode(imagen, 84).data
}

type SafeSearch = Record<string, unknown>
const niveles = ['VERY_UNLIKELY', 'UNLIKELY', 'POSSIBLE', 'LIKELY', 'VERY_LIKELY']
const revisar = ['adult', 'racy', 'violence', 'medical']

class ErrorRevision extends Error {
  constructor(readonly codigo: string, readonly estado?: number) {
    super(codigo)
  }
}

function codigoTecnico(valor: unknown) {
  return typeof valor === 'string' && /^[A-Z][A-Z_0-9]{1,80}$/.test(valor) ? valor : undefined
}

async function moderar(bytes: Uint8Array, apiKey: string) {
  const url = 'https://vision.googleapis.com/v1/images:annotate'
  let binario = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      requests: [{ image: { content: btoa(binario) }, features: [{ type: 'SAFE_SEARCH_DETECTION' }] }],
    }),
  })
  const datos = await respuesta.json().catch(() => null) as {
    error?: { status?: string; details?: { reason?: string }[] }
    responses?: { error?: { code?: number }; safeSearchAnnotation?: SafeSearch }[]
  } | null
  if (!respuesta.ok) {
    const motivo = datos?.error?.details?.map(({ reason }) => codigoTecnico(reason)).find(Boolean)
    throw new ErrorRevision(motivo ?? codigoTecnico(datos?.error?.status) ?? 'VISION_HTTP', respuesta.status)
  }
  const resultado = datos?.responses?.[0]
  if (resultado?.error || !resultado?.safeSearchAnnotation) {
    throw new ErrorRevision('VISION_SIN_CLASIFICACION', resultado?.error?.code)
  }
  const señales = revisar.map((categoria) => niveles.indexOf(String(resultado.safeSearchAnnotation?.[categoria])))
  if (señales.some((nivel) => nivel < 0)) throw new ErrorRevision('VISION_RESULTADO_INCOMPLETO')
  return señales.every((nivel) => nivel < 2)
}

Deno.serve(async (req: Request) => {
  const url = Deno.env.get('SUPABASE_URL')
  const adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const revisarContenido = Deno.env.get('REVISAR_CONTENIDO_AVATAR') === 'true'
  const visionKey = Deno.env.get('VISION_API_KEY')?.trim()
  const configurado = Boolean(url && adminKey && (!revisarContenido || visionKey))
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: { ...cors, 'X-Avatar-Revision': configurado ? (revisarContenido ? 'configured' : 'disabled') : 'unconfigured' },
    })
  }
  if (req.method !== 'POST') return responder(405, { mensaje: 'Método no permitido.' })

  const token = req.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1]
  if (!token) return responder(401, { mensaje: 'Inicia sesión para cambiar la foto.' })
  if (!url || !adminKey || (revisarContenido && !visionKey)) {
    return responder(503, { codigo: 'avatar_sin_configurar', mensaje: 'La subida de fotos no está disponible en este momento.' })
  }

  const supabase = createClient(url, adminKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  let etapa = 'sesion'
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token)
    if (error || !user || user.is_anonymous) {
      return responder(401, { mensaje: 'Inicia sesión para cambiar la foto.' })
    }

    if (req.headers.get('content-type') !== 'image/jpeg' || Number(req.headers.get('content-length')) > MAX_BYTES) {
      return responder(400, { mensaje: 'El archivo de imagen no se pudo procesar.' })
    }
    etapa = 'limite'
    const { data: permitido, error: errorLimite } = await supabase.rpc('reservar_revision_avatar', { usuario: user.id })
    if (errorLimite) throw errorLimite
    if (!permitido) return responder(429, { mensaje: 'Espera unos segundos antes de volver a cambiar la foto.' })

    let bytes: Uint8Array
    try {
      bytes = await leerImagen(req)
    } catch {
      return responder(400, { mensaje: 'El archivo de imagen no se pudo procesar.' })
    }

    if (revisarContenido && visionKey) {
      etapa = 'vision'
      if (!await moderar(bytes, visionKey)) {
        return responder(422, { mensaje: 'La foto no pasó la revisión de contenido. Prueba con una imagen apta para todos los públicos.' })
      }
    }

    etapa = 'lectura_perfil'
    const { data: perfil, error: errorPerfil } = await supabase.from('profiles')
      .select('avatar_url').eq('id', user.id).single()
    if (errorPerfil || !perfil) throw errorPerfil ?? new Error('Perfil no encontrado')

    etapa = 'subida'
    const bucket = supabase.storage.from('avatars')
    const ruta = `${user.id}/${revisarContenido ? 'aprobado' : 'avatar'}-${crypto.randomUUID()}.jpg`
    const foto = new Blob([new Uint8Array(bytes)], { type: 'image/jpeg' })
    const { error: errorSubida } = await bucket.upload(ruta, foto, { contentType: 'image/jpeg', cacheControl: '3600' })
    if (errorSubida) throw errorSubida

    etapa = 'actualizacion_perfil'
    const avatarUrl = bucket.getPublicUrl(ruta).data.publicUrl
    const cambio = supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', user.id)
    const condicionado = perfil.avatar_url === null ? cambio.is('avatar_url', null) : cambio.eq('avatar_url', perfil.avatar_url)
    const { data: actualizado, error: errorCambio } = await condicionado.select().maybeSingle()
    if (errorCambio || !actualizado) {
      // Una respuesta de red ambigua no demuestra que la escritura haya fallado.
      if (!errorCambio) {
        await bucket.remove([ruta])
        return responder(409, { mensaje: 'La foto cambió en otra sesión. Vuelve a intentarlo.' })
      }
      const { data: confirmado, error: errorConfirmacion } = await supabase.from('profiles')
        .select('id, avatar_url').eq('id', user.id).maybeSingle()
      if (!errorConfirmacion && confirmado?.avatar_url !== avatarUrl) await bucket.remove([ruta])
      throw errorCambio
    }

    const prefijo = bucket.getPublicUrl(`${user.id}/`).data.publicUrl
    const anterior = perfil.avatar_url?.startsWith(prefijo) ? perfil.avatar_url.slice(prefijo.length) : ''
    if (/^(?:avatar-\d+\.(?:png|jpg|webp|avif)|(?:avatar|aprobado)-[\da-f-]+\.jpg)$/.test(anterior)) {
      await bucket.remove([`${user.id}/${anterior}`]).catch(() => undefined)
    }
    return responder(200, { perfil: actualizado })
  } catch (error) {
    const info = error as { code?: string; status?: number | string; statusCode?: string } | null
    const estado = Number(error instanceof ErrorRevision ? error.estado : info?.status ?? info?.statusCode)
    const codigo = error instanceof ErrorRevision ? error.codigo : codigoTecnico(info?.code)
    console.error('avatar_revision_error', JSON.stringify({
      etapa,
      ...(codigo ? { codigo } : {}),
      ...(Number.isInteger(estado) && estado >= 1 && estado <= 599 ? { estado } : {}),
    }))
    return responder(503, { mensaje: 'No pudimos guardar la foto. Tu foto anterior se conserva.' })
  }
})
