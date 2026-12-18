import { useEffect, useRef, type RefObject } from 'react'

const FOCALIZABLES =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/**
 * Comportamiento de diálogo modal: bloquea el scroll del fondo, mueve el foco
 * al panel, atrapa Tab/Shift+Tab y cierra con Escape devolviendo el foco.
 *
 * Se usa en los modales del Modo Avanzado; el drawer tiene su propia copia
 * porque gestiona además el desmontaje del panel.
 */
export function useFocoModal<T extends HTMLElement>(
  activo: boolean,
  ref: RefObject<T | null>,
  onCerrar: () => void,
) {
  const cerrarRef = useRef(onCerrar)
  useEffect(() => {
    cerrarRef.current = onCerrar
  }, [onCerrar])

  useEffect(() => {
    if (!activo) return
    const panel = ref.current
    if (!panel) return

    const previo = document.activeElement as HTMLElement | null
    const overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focalizables = () =>
      Array.from(panel.querySelectorAll<HTMLElement>(FOCALIZABLES)).filter(
        (el) => el.offsetParent !== null,
      )

    ;(focalizables()[0] ?? panel).focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        cerrarRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const lista = focalizables()
      if (lista.length === 0) return
      const primero = lista[0]
      const ultimo = lista[lista.length - 1]
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflowPrevio
      previo?.focus()
    }
  }, [activo, ref])
}
