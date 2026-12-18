import { nivelDe } from './contenido'

/**
 * Reemplaza el "Tier N" técnico por un nivel en palabras.
 * `className` permite heredar los colores ya definidos para cada tier.
 */
export function NivelBadge({
  tier,
  className = '',
}: {
  tier: number | null | undefined
  className?: string
}) {
  const nivel = nivelDe(tier)
  if (!nivel) return null

  return (
    <span
      className={`nivel-badge tier-${nivel.nivel} ${className}`.trim()}
      title={nivel.descripcion}
    >
      Nivel {nivel.nivel}/5 · {nivel.label}
    </span>
  )
}
