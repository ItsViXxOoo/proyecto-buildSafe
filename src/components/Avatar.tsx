import { iniciales } from '../lib/iniciales'
import { nombreVisible } from '../lib/social'
import type { Perfil } from '../hooks/usePerfil'

interface AvatarProps {
  perfil: Perfil | null | undefined
  tamano?: number
  className?: string
}

export function Avatar({ perfil, tamano = 40, className = '' }: AvatarProps) {
  const nombre = nombreVisible(perfil)
  const estilo = { width: tamano, height: tamano, fontSize: Math.max(11, tamano * 0.36) }
  if (perfil?.avatar_url) {
    return (
      <img
        src={perfil.avatar_url}
        alt={`Foto de ${nombre}`}
        className={`social-avatar ${className}`}
        style={estilo}
        loading="lazy"
      />
    )
  }
  return (
    <span
      className={`social-avatar social-avatar-iniciales ${className}`}
      style={estilo}
      aria-hidden={perfil ? undefined : true}
    >
      {iniciales(perfil?.full_name || perfil?.username, perfil?.username)}
    </span>
  )
}
