/**
 * URLs de fotos de componentes.
 *
 * SoloTodo entrega PNGs de 400×400; para miniaturas pedimos una variante más
 * liviana reescribiendo `width`/`height` (misma imagen, ~3× menos peso).
 */
export function fotoUrl(url: string | null | undefined, ancho = 200): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    if (/(^|\.)solotodo\.com$/i.test(u.hostname)) {
      u.searchParams.set('width', String(ancho))
      u.searchParams.set('height', String(ancho))
      return u.toString()
    }
  } catch {
    // URL no absoluta o inválida: se usa tal cual.
  }
  return url
}
