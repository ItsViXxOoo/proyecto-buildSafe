import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Vuelve al inicio al cambiar de ruta.
 *
 * Sin esto, React Router conserva el scroll de la pantalla anterior y al
 * entrar al Modo Avanzado (o al volver al perfil) los mensajes de la parte
 * superior quedaban fuera de vista.
 */
export function ScrollToTop() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, search])

  return null
}
