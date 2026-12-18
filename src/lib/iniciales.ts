/**
 * Iniciales para el avatar del Header y del perfil.
 *
 * Usa nombre + apellido cuando están disponibles y cae al email (o a "U")
 * cuando el usuario todavía no completó su nombre.
 */
export function iniciales(
  nombre?: string | null,
  email?: string | null,
): string {
  const limpio = nombre?.trim()
  if (limpio) {
    const partes = limpio.split(/\s+/)
    if (partes.length >= 2) {
      return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
    }
    return partes[0][0]?.toUpperCase() ?? 'U'
  }
  return email?.[0]?.toUpperCase() ?? 'U'
}
