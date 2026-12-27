import { Link, Outlet, useLocation } from 'react-router-dom'
import { IconoInterfaz } from '../IconoInterfaz'

/**
 * Shell transaccional para Login, Registro y recuperación de contraseña.
 * No incluye el Header ni el Footer del sitio.
 */
export function AuthShell() {
  const { pathname } = useLocation()
  const conPresentacion = pathname === '/login' || pathname === '/registro'

  return (
    <div className="auth-shell">
      <main className={conPresentacion ? 'auth-shell-main auth-shell-main--amplio' : 'auth-shell-main'}>
        <div className="auth-shell-inner">
          <Link to="/" className="auth-shell-brand" aria-label="BuildSafe, volver al inicio">
            <IconoInterfaz nombre="desktop_windows" />
            <span>BuildSafe</span>
          </Link>
          <Outlet />
        </div>
        {conPresentacion && (
          <aside className="auth-presentacion" aria-labelledby="auth-presentacion-titulo">
            <img src="/landing-torre-azul.webp" width="1536" height="1024" alt="" />
            <div className="auth-presentacion-texto">
              <h2 id="auth-presentacion-titulo">Tu próxima PC</h2>
              <p>Guarda configuraciones, retoma tus montajes y comparte lo que aprendes con la comunidad.</p>
              <Link to="/builder">
                Explorar el armador <IconoInterfaz nombre="arrow_forward" />
              </Link>
            </div>
          </aside>
        )}
      </main>
    </div>
  )
}
