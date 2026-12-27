import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { BIBLIOTECA } from '../lib/biblioteca'
import { IconoInterfaz } from './IconoInterfaz'

const COLUMNS = [
  {
    title: 'Plataforma',
    links: [
      { label: 'PC Builder', to: '/builder' },
      { label: 'Modo avanzado', to: '/builder-avanzado' },
      { label: 'Montajes', to: '/montajes' },
      { label: 'Comparador', to: '/comparador' },
      { label: 'Simulador', to: '/simulador' },
    ],
  },
  {
    title: 'Recursos',
    links: [
      { label: 'Guías y análisis', to: '/guias' },
      { label: 'Ayuda y glosario', to: '/ayuda' },
      { label: 'Preguntas frecuentes', to: '/#preguntas-frecuentes' },
    ],
  },
]

export function Footer() {
  const { user } = useAuth()
  const cuenta = user
    ? {
        title: 'Mi biblioteca',
        links: [
          { label: 'Mis configuraciones', to: BIBLIOTECA.configuraciones },
          { label: 'Montajes guardados', to: BIBLIOTECA.guardados },
          { label: 'Mis guías', to: BIBLIOTECA.guias },
        ],
      }
    : {
        title: 'Cuenta',
        links: [
          { label: 'Iniciar sesión', to: '/login' },
          { label: 'Crear cuenta', to: '/registro' },
        ],
      }
  return (
    <footer className="site-footer">
      <div className="container site-footer-grid">
        <div className="site-footer-brand">
          <Link to="/" className="brand">
            <IconoInterfaz nombre="desktop_windows" />
            <span>BuildSafe</span>
          </Link>
          <p>
            Armá tu PC con el catálogo de componentes, verificá la compatibilidad
            y compartí tu montaje con la comunidad.
          </p>
          <p className="copyright">
            © {new Date().getFullYear()} BuildSafe. Todos los derechos reservados.
          </p>
        </div>
        {[...COLUMNS, cuenta].map((col) => (
          <div key={col.title} className="site-footer-col">
            <h3>{col.title}</h3>
            <ul>
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
