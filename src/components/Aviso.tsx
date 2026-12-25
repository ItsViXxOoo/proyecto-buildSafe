import type { ReactNode } from 'react'
import { IconoInterfaz } from './IconoInterfaz'
import './aviso.css'

export type TipoAviso = 'error' | 'exito' | 'advertencia'

const iconos: Record<TipoAviso, string> = {
  error: 'error',
  exito: 'check_circle',
  advertencia: 'warning',
}

interface AvisoProps {
  tipo: TipoAviso
  titulo?: string
  children?: ReactNode
  className?: string
  onCerrar?: () => void
  anunciar?: boolean
}

export function Aviso({
  tipo,
  titulo,
  children,
  className = '',
  onCerrar,
  anunciar = true,
}: AvisoProps) {
  return (
    <div
      className={`aviso aviso--${tipo} ${className}`}
      data-aviso-error={tipo === 'error' && anunciar ? '' : undefined}
    >
      <IconoInterfaz nombre={iconos[tipo]} className="aviso-icono" />
      <div
        className="aviso-contenido"
        role={anunciar ? (tipo === 'error' ? 'alert' : 'status') : undefined}
      >
        {titulo && <strong className="aviso-titulo">{titulo}</strong>}
        {children && <div>{children}</div>}
      </div>
      {onCerrar && (
        <button
          type="button"
          className="aviso-cerrar"
          aria-label="Cerrar aviso"
          onClick={onCerrar}
        >
          <IconoInterfaz nombre="close" />
        </button>
      )}
    </div>
  )
}
