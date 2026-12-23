import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { supabase } from '../lib/supabase'
import { iniciales } from '../lib/iniciales'

const NAV_LINKS = [
  { to: '/', label: 'Inicio' },
  { to: '/builder', label: 'PC Builder' },
  { to: '/montajes', label: 'Montajes', pronto: true },
  { to: '/guias', label: 'Guías', pronto: true },
  { to: '/comparador', label: 'Comparador', pronto: true },
  { to: '/simulador', label: 'Simulador', pronto: true },
]

const ESCRITORIO_MQ = '(min-width: 1240px)'

export function Header() {
  const { user, loading, toast } = useAuth()
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const [rutaMenu, setRutaMenu] = useState(location.pathname)
  const avatarUrl =
    typeof user?.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url
      : undefined

  // Si cambia la ruta (por ejemplo con el botón Atrás), cerramos el menú.
  if (rutaMenu !== location.pathname) {
    setRutaMenu(location.pathname)
    setMenuAbierto(false)
  }

  useEffect(() => {
    if (!menuAbierto) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuAbierto(false)
        menuBtnRef.current?.focus()
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuAbierto(false)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuAbierto])

  useEffect(() => {
    const mq = window.matchMedia(ESCRITORIO_MQ)
    const onCambio = (e: MediaQueryListEvent) => {
      if (e.matches) setMenuAbierto(false)
    }
    mq.addEventListener('change', onCambio)
    return () => mq.removeEventListener('change', onCambio)
  }, [])

  async function handleLogout() {
    try {
      setLogoutError(null)
      setMenuAbierto(false)
      await supabase.auth.signOut()
    } catch {
      setLogoutError('No se pudo cerrar sesión')
    }
  }

  return (
    <header className="site-header" ref={headerRef}>
      <div className="container site-header-inner">
        <div className="site-header-left">
          <Link to="/" className="brand">
            <span className="material-symbols-outlined" aria-hidden="true">
              computer
            </span>
            <span>BuildSafe</span>
          </Link>
          <nav className="site-nav" aria-label="Principal">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                {item.label}
                {item.pronto && <span className="nav-soon">Pronto</span>}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="site-header-right">
          {!loading && !user && (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm header-auth-btn">
                Iniciar sesión
              </Link>
              <Link to="/registro" className="btn btn-primary btn-sm header-auth-btn">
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
                aria-label="Cerrar sesión"
              >
                <span className="material-symbols-outlined">logout</span>
              </button>
              {logoutError && <span className="error-text">{logoutError}</span>}
            </>
          )}
          <button
            ref={menuBtnRef}
            type="button"
            className="menu-toggle"
            aria-expanded={menuAbierto}
            aria-controls="menu-movil"
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuAbierto((v) => !v)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {menuAbierto ? 'close' : 'menu'}
            </span>
          </button>
          {toast && <div className="toast-success">{toast}</div>}
        </div>
      </div>
      {menuAbierto && (
        <div id="menu-movil" className="site-mobile-menu">
          <nav className="site-mobile-nav" aria-label="Principal en móvil">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMenuAbierto(false)}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                {item.label}
                {item.pronto && <span className="nav-soon">Pronto</span>}
              </NavLink>
            ))}
          </nav>
          {!loading && !user && (
            <div className="site-mobile-auth">
              <Link
                to="/login"
                className="btn btn-ghost"
                onClick={() => setMenuAbierto(false)}
              >
                Iniciar sesión
              </Link>
              <Link
                to="/registro"
                className="btn btn-primary"
                onClick={() => setMenuAbierto(false)}
              >
                Crear cuenta
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
