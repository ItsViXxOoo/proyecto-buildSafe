import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { supabase } from '../lib/supabase'
import { iniciales } from '../lib/iniciales'

const NAV_LINKS = [
  { to: '/', label: 'Inicio' },
  { to: '/builder', label: 'PC Builder' },
  { to: '/', label: 'Montajes' },
  { to: '/', label: 'Guías' },
  { to: '/', label: 'Comparador' },
  { to: '/', label: 'Simulador' },
]

export function Header() {
  const { user, loading, toast } = useAuth()
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const avatarUrl =
    typeof user?.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url
      : undefined

  async function handleLogout() {
    try {
      setLogoutError(null)
      await supabase.auth.signOut()
    } catch {
      setLogoutError('No se pudo cerrar sesión')
    }
  }

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <div className="site-header-left">
          <Link to="/" className="brand">
            <span className="material-symbols-outlined" aria-hidden="true">
              computer
            </span>
            <span>BuildSafe</span>
          </Link>
          <nav className="site-nav" aria-label="Principal">
            {NAV_LINKS.map((item, i) => (
              <NavLink
                key={`${item.label}-${i}`}
                to={item.to}
                className={({ isActive }) =>
                  isActive && i === 0 ? 'active' : undefined
                }
                end={i === 0}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="site-header-right">
          {!loading && !user && (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Iniciar sesión
              </Link>
              <Link to="/registro" className="btn btn-primary btn-sm">
                Crear cuenta
              </Link>
            </>
          )}
          {!loading && user && (
            <>
              <Link
                to="/perfil"
                className="user-chip"
                title="Ir a mi perfil"
                aria-label="Ir a mi perfil"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" />
                ) : (
                  iniciales(
                    user.user_metadata?.full_name as string | undefined,
                    user.email,
                  )
                )}
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm logout-btn"
                onClick={handleLogout}
                title="Cerrar sesión"
              >
                <span className="material-symbols-outlined">logout</span>
              </button>
              {logoutError && <span className="error-text">{logoutError}</span>}
            </>
          )}
          {toast && <div className="toast-success">{toast}</div>}
        </div>
      </div>
    </header>
  )
}
