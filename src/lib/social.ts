// Helpers compartidos por Montajes, perfiles públicos y comentarios.

export const PROPOSITOS = [
  { value: 'gaming', label: 'Juegos', icono: 'sports_esports' },
  { value: 'oficina', label: 'Oficina', icono: 'work' },
  { value: 'edicion', label: 'Edición', icono: 'movie_edit' },
  { value: 'streaming', label: 'Transmisión en vivo', icono: 'live_tv' },
] as const

export type Proposito = (typeof PROPOSITOS)[number]['value']

export function metaProposito(valor: string | null | undefined) {
  return PROPOSITOS.find((p) => p.value === valor) ?? null
}

export function nombreVisible(perfil: {
  full_name?: string | null
  username?: string | null
} | null | undefined): string {
  if (!perfil) return 'Usuario de BuildSafe'
  return perfil.full_name?.trim() || perfil.username || 'Usuario de BuildSafe'
}

export function nombreUsuario(perfil: { username?: string | null } | null | undefined): string {
  return perfil?.username ? `@${perfil.username}` : ''
}

export function mensajeErrorSocial(error: unknown): string {
  const e = error as { message?: string; code?: string; details?: string } | null
  const raw = `${e?.message ?? ''} ${e?.details ?? ''}`
  if (raw.includes('row-level security') || e?.code === '42501') {
    return 'No tienes permisos para realizar esta acción.'
  }
  if (raw.includes('comments_content_length')) return 'El comentario debe tener entre 1 y 2000 caracteres.'
  if (raw.includes('comment_reply_depth_exceeded')) return 'Solo se puede responder a comentarios principales (un nivel).'
  if (raw.includes('build_ratings_score_range')) return 'La valoración debe estar entre 1 y 5 estrellas.'
  if (raw.includes('duplicate key') || e?.code === '23505') {
    return 'La acción ya estaba registrada. Actualiza e intenta de nuevo.'
  }
  return e?.message || 'No se pudo completar la acción.'
}
