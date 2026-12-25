import { NavLink } from 'react-router-dom'
import { IconoInterfaz } from './IconoInterfaz'

export function NavegacionSegmentada({
  etiqueta,
  enlaces,
  className = '',
}: {
  etiqueta: string
  enlaces: readonly { to: string; icono: string; label: string; end?: boolean }[]
  className?: string
}) {
  return (
    <nav className={`navegacion-segmentada ${className}`} aria-label={etiqueta}>
      {enlaces.map(({ to, icono, label, end = true }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={(e) => {
            if (
              e.currentTarget.getAttribute('aria-current') === 'page' &&
              !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
            ) {
              e.preventDefault()
            }
          }}
        >
          <IconoInterfaz nombre={icono} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
