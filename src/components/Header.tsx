import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { iniciales } from '../lib/iniciales'
import { BIBLIOTECA, esRutaBiblioteca } from '../lib/biblioteca'
import { IconoInterfaz } from './IconoInterfaz'
import { usePerfil } from '../hooks/usePerfil'

const NAV_LINKS = [
  { to: '/', label: 'Inicio' },
  { to: '/builder', label: 'PC Builder' },
  { to: '/montajes', label: 'Montajes' },
  { to: '/guias', label: 'Guías' },
  { to: '/comparador', label: 'Comparador' },
  { to: '/simulador', label: 'Simulador' },
]

export function Header() {
  const { user, loading, cerrarSesion, cerrandoSesion } = useAuth()
  const { perfil } = usePerfil()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const [rutaMenu, setRutaMenu] = useState(location.key)
  const enBiblioteca = esRutaBiblioteca(location.pathname) || Boolean(user && (
    (location.pathname.startsWith('/montajes/') && location.state?.origen === BIBLIOTECA.guardados) ||
    (location.pathname.startsWith('/guias/') && location.state?.origen === BIBLIOTECA.guias) ||
    /^\/guias\/editor(\/|$)/.test(location.pathname)
  ))
  const avatarUrl = perfil?.avatar_url

  // Si cambia la ruta (por ejemplo con el botón Atrás), cerramos el menú.
  if (rutaMenu !== location.key) {
    setRutaMenu(location.key)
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
    const mq = window.matchMedia('(min-width: 961px)')
    const onCambio = (e: MediaQueryListEvent) => {
      if (e.matches) setMenuAbierto(false)
    }
    mq.addEventListener('change', onCambio)
    return () => mq.removeEventListener('change', onCambio)
  }, [])

  function handleLogout() {
    setMenuAbierto(false)
    void cerrarSesion()
  }

  function enlacesPrincipales(movil = false) {
    return NAV_LINKS.map(({ to, label }) => {
      const esBuilder = to === '/builder' && /^\/builder-(rapido|avanzado)(\/|$)/.test(location.pathname)
      const exacta = location.pathname === to
      const enSeccion = !enBiblioteca && to !== '/' && (
        location.pathname.startsWith(`${to}/`) || esBuilder
      )

      return (
        <Link
          key={to}
          to={to}
          aria-current={exacta ? 'page' : enSeccion ? 'location' : undefined}
          className={exacta || enSeccion ? 'active' : undefined}
          onClick={movil ? () => setMenuAbierto(false) : undefined}
        >
          {label}
        </Link>
      )
    })
  }

  return (
    <header className="site-header" ref={headerRef}>
      <div className="container site-header-inner">
        <div className="site-header-left">
          <Link to="/" className="brand">
            <IconoInterfaz nombre="desktop_windows" />
            <span>BuildSafe</span>
          </Link>
          <nav className="site-nav" aria-label="Principal">
            {enlacesPrincipales()}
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
                to={BIBLIOTECA.configuraciones}
                aria-current={
                  location.pathname.replace(/\/$/, '') === BIBLIOTECA.configuraciones
                    ? 'page'
                    : enBiblioteca ? 'location' : undefined
                }
                className={`user-chip${enBiblioteca ? ' activo' : ''}`}
              >
                <span className="user-chip-avatar" aria-hidden="true">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" />
                  ) : (
                    iniciales(
                      user.user_metadata?.full_name as string | undefined,
                      user.email,
                    )
                  )}
                </span>
                <span>Mi perfil</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm logout-btn"
                onClick={handleLogout}
                disabled={cerrandoSesion}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <IconoInterfaz nombre="logout" />
              </button>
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
            <IconoInterfaz nombre={menuAbierto ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
      {menuAbierto && (
        <div id="menu-movil" className="site-mobile-menu">
          <nav className="site-mobile-nav" aria-label="Principal en móvil">
            {enlacesPrincipales(true)}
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
