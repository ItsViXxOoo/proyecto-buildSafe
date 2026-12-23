import { m, useReducedMotion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'

type RevealProps = {
  children: ReactNode
  className?: string
  /** Retardo en segundos para escalonar elementos hermanos. */
  delay?: number
  /** Desplazamiento vertical inicial en píxeles. */
  y?: number
}

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * Revela su contenido con un fade + slide cuando entra en el viewport.
 * Se anima una sola vez y solo con transform/opacity (sin layout shifts).
 * Con `prefers-reduced-motion` renderiza el contenido sin animación.
 */
export function Reveal({ children, className, delay = 0, y = 20 }: RevealProps) {
  const reduce = useReducedMotion()

  if (reduce) {
    return <div className={className}>{children}</div>
  }

  const variants: Variants = {
    hidden: { opacity: 0, y },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, delay, ease: EASE },
    },
  }

  return (
    <m.div
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '0px 0px -70px 0px' }}
    >
      {children}
    </m.div>
  )
}
