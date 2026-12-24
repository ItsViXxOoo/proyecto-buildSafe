import { Link } from 'react-router-dom'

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
      { label: 'Mis guías', to: '/guias/mias' },
      { label: 'Crear una guía', to: '/guias/editor' },
      { label: 'Montajes guardados', to: '/montajes?tab=guardados' },
    ],
  },
  {
    title: 'Comunidad',
    links: [
      { label: 'Explorar montajes', to: '/montajes' },
      { label: 'Mi perfil', to: '/perfil' },
      { label: 'Iniciar sesión', to: '/login' },
      { label: 'Crear cuenta', to: '/registro' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-grid">
        <div className="site-footer-brand">
          <Link to="/" className="brand">
            <span className="material-symbols-outlined" aria-hidden="true">
              computer
            </span>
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
        {COLUMNS.map((col) => (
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
