import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'

/**
 * Vuelve al inicio al cambiar de ruta.
 *
 * Sin esto, React Router conserva el scroll de la pantalla anterior y al
 * entrar al Modo Avanzado (o al volver al perfil) los mensajes de la parte
 * superior quedaban fuera de vista.
 */
export function ScrollToTop() {
  const { pathname, hash, search } = useLocation()
  const { loading } = useAuth()
  const configuracion = pathname === '/builder-avanzado'
    ? new URLSearchParams(search).get('build')
    : null

  useEffect(() => {
    if (loading) return
    if (hash) {
      const destino = document.getElementById(hash.slice(1))
      if (destino) {
        destino.focus({ preventScroll: true })
        destino.scrollIntoView({ block: 'start' })
        return
      }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash, loading, configuracion])

  return null
}
