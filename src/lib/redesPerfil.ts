export const REDES_PERFIL = [
  { campo: 'instagram_url', nombre: 'Instagram', host: 'instagram.com', ejemplo: '/tu_usuario' },
  { campo: 'tiktok_url', nombre: 'TikTok', host: 'tiktok.com', ejemplo: '/@tu_usuario' },
  { campo: 'youtube_url', nombre: 'YouTube', host: 'youtube.com', ejemplo: '/@tu_canal' },
  { campo: 'x_url', nombre: 'X', host: 'x.com', ejemplo: '/tu_usuario' },
] as const

export type CampoRedPerfil = (typeof REDES_PERFIL)[number]['campo']
export type RedesPerfil = Record<CampoRedPerfil, string | null>

const RUTAS_PERFIL: Record<CampoRedPerfil, RegExp> = {
  instagram_url: /^\/[a-z\d._]{1,30}$/i,
  tiktok_url: /^\/@[a-z\d._]{1,24}$/i,
  youtube_url: /^\/(?:@(?:[a-z\d_.-]|%[a-f\d]{2}){1,120}|channel\/[a-z\d_-]+|(?:c|user)\/[a-z\d_.-]+)$/i,
  x_url: /^\/[a-z\d_]{1,15}$/i,
}

export function normalizarRedPerfil(campo: CampoRedPerfil, valor: string | null | undefined): string | null {
  const red = REDES_PERFIL.find((opcion) => opcion.campo === campo)
  if (!red || !valor?.trim()) return null

  try {
    const enlace = new URL(valor.trim())
    const host = enlace.hostname.replace(/^(www\.|m\.)/, '')
    const esTwitter = campo === 'x_url' && host === 'twitter.com'
    if (enlace.protocol !== 'https:' || enlace.username || enlace.password || enlace.port) return null
    if (host !== red.host && !esTwitter) return null

    const ruta = enlace.pathname.replace(/\/$/, '')
    if (!RUTAS_PERFIL[campo].test(ruta)) return null
    const url = `https://${red.host}${ruta}`
    return url.length <= 240 ? url : null
  } catch {
    return null
  }
}
