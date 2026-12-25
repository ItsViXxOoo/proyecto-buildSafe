import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconoInterfaz } from './IconoInterfaz'

export function MontajePortada({
  to,
  label,
  imagen,
  origen,
  children,
}: {
  to: string
  label: string
  imagen: string | null
  origen?: string
  children?: ReactNode
}) {
  return (
    <Link to={to} state={origen ? { origen } : undefined} className="montaje-portada" aria-label={label}>
      <span className="montaje-portada-vacia" aria-hidden="true">
        <IconoInterfaz nombre="desktop_windows" />
      </span>
      {imagen && (
        <img
          src={imagen}
          alt=""
          loading="lazy"
          onError={(e) => { e.currentTarget.hidden = true }}
        />
      )}
      {children}
    </Link>
  )
}
