import type { ReactNode } from 'react'
import { IconoInterfaz } from './IconoInterfaz'

export function CabeceraPagina({
  titulo,
  descripcion,
  icono,
  acciones,
}: {
  titulo: string
  descripcion?: string
  icono: string
  acciones?: ReactNode
}) {
  return (
    <header className="cabecera-pagina">
      <div className="cabecera-pagina-contenido">
        <span className="cabecera-pagina-icono"><IconoInterfaz nombre={icono} /></span>
        <div>
          <h1>{titulo}</h1>
          {descripcion && <p>{descripcion}</p>}
        </div>
      </div>
      {acciones && <div className="cabecera-pagina-acciones">{acciones}</div>}
    </header>
  )
}
