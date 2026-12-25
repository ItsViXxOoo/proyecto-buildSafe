import type { ReactNode } from 'react'
import { IconoInterfaz } from './IconoInterfaz'
import './ayuda-contextual.css'

interface AyudaContextualProps {
  titulo?: string
  children: ReactNode
}

/**
 * Bloque plegable con la explicación de por qué se hace una pregunta.
 * Usa <details> nativo: funciona con teclado y lectores de pantalla sin JS.
 */
export function AyudaContextual({
  titulo = '¿Por qué te preguntamos esto?',
  children,
}: AyudaContextualProps) {
  return (
    <details className="ayuda-contextual">
      <summary>
        <IconoInterfaz nombre="help" />
        <span>{titulo}</span>
        <IconoInterfaz nombre="expand_more" className="ayuda-chevron" />
      </summary>
      <div className="ayuda-contextual-body">{children}</div>
    </details>
  )
}
