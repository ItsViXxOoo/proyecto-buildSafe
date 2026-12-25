import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { BIBLIOTECA } from '../lib/biblioteca'
import { NavegacionSegmentada } from './NavegacionSegmentada'

const secciones = [
  { to: BIBLIOTECA.configuraciones, icono: 'desktop_windows', label: 'Mis configuraciones' },
  { to: BIBLIOTECA.guardados, icono: 'bookmark', label: 'Montajes guardados' },
  { to: BIBLIOTECA.guias, icono: 'menu_book', label: 'Mis guías' },
]

export function BibliotecaLayout() {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()

  if (!user) {
    return <Navigate to="/login" state={{ from: pathname + search + hash }} replace />
  }

  return (
    <div className="social-page biblioteca-page">
      <div className="container social-container">
        <NavegacionSegmentada etiqueta="Mi biblioteca" enlaces={secciones} className="biblioteca-nav" />
        <Outlet />
      </div>
    </div>
  )
}
