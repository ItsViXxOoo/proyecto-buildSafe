import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Vuelve al inicio al cambiar de ruta y resuelve anclas (`/#seccion`).
 *
 * Sin esto, React Router conserva el scroll de la pantalla anterior y al
 * entrar al Modo Avanzado (o al volver al perfil) los mensajes de la parte
 * superior quedaban fuera de vista.
 *
 * Las anclas reintentan unos instantes porque la landing se carga de forma
 * diferida y el elemento destino puede no existir todavía en el primer frame.
 */
export function ScrollToTop() {
  const { pathname, search, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      if (!id) return

      const reducido = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      const desplazar = () => {
        const destino = document.getElementById(id)
        if (!destino) return false
        destino.scrollIntoView({
          behavior: reducido ? 'auto' : 'smooth',
          block: 'start',
        })
        return true
      }

      if (desplazar()) return

      let intentos = 0
      const timer = window.setInterval(() => {
        intentos += 1
        if (desplazar() || intentos >= 20) window.clearInterval(timer)
      }, 50)

      return () => window.clearInterval(timer)
    }

    window.scrollTo(0, 0)
  }, [pathname, search, hash])

  return null
}
