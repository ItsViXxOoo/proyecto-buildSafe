import type { ReactNode } from 'react'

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
        <span className="material-symbols-outlined">help</span>
        <span>{titulo}</span>
        <span className="material-symbols-outlined ayuda-chevron">expand_more</span>
      </summary>
      <div className="ayuda-contextual-body">{children}</div>
    </details>
  )
}
