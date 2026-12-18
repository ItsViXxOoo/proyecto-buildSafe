import { Link } from 'react-router-dom'

const COLUMNS = [
  {
    title: 'Plataforma',
    links: [
      { label: 'PC Builder', to: '/builder' },
      { label: 'Montajes', to: '/montajes' },
      { label: 'Comparador', to: '/comparador' },
      { label: 'Simulador', to: '/simulador' },
    ],
  },
  {
    title: 'Recursos',
    links: [
      { label: 'Guías', to: '/guias' },
      { label: 'Blog', to: '/blog' },
      { label: 'Centro de ayuda', to: '/centro-de-ayuda' },
      { label: 'FAQ', to: '/faq' },
    ],
  },
  {
    title: 'Comunidad',
    links: [
      { label: 'Montajes de la comunidad', to: '/montajes' },
      { label: 'Perfil público', to: '/perfil-publico' },
      { label: 'Notificaciones', to: '/notificaciones' },
    ],
  },
  {
    title: 'Soporte',
    links: [
      { label: 'Contacto', to: '/contacto' },
      { label: 'Términos', to: '/terminos' },
      { label: 'Privacidad', to: '/privacidad' },
    ],
  },
  {
    title: 'Compañía',
    links: [
      { label: 'Centro de ayuda', to: '/centro-de-ayuda' },
      { label: 'Contacto', to: '/contacto' },
      { label: 'FAQ', to: '/faq' },
      { label: 'Términos', to: '/terminos' },
      { label: 'Privacidad', to: '/privacidad' },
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
            La plataforma más precisa para diseñar y validar tu PC personalizado.
          </p>
          <p className="copyright">
            © 2024 BuildSafe. Todos los derechos reservados.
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
