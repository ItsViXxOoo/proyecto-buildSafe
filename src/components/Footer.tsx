import { Link } from 'react-router-dom'

const COLUMNS: {
  title: string
  links: { label: string; to: string; pronto?: boolean }[]
}[] = [
  {
    title: 'Plataforma',
    links: [
      { label: 'PC Builder', to: '/builder' },
      { label: 'Modo Rápido', to: '/builder-rapido/presupuesto' },
      { label: 'Modo Avanzado', to: '/builder-avanzado' },
      { label: 'Cómo funciona', to: '/#como-funciona' },
    ],
  },
  {
    title: 'Próximamente',
    links: [
      { label: 'Montajes', to: '/montajes' },
      { label: 'Guías', to: '/guias' },
      { label: 'Comparador', to: '/comparador' },
      { label: 'Simulador', to: '/simulador' },
    ],
  },
  {
    title: 'Recursos',
    links: [
      { label: 'Preguntas frecuentes', to: '/#preguntas-frecuentes' },
      { label: 'Compatibilidad', to: '/#compatibilidad' },
      { label: 'Centro de ayuda', to: '/centro-de-ayuda' },
      { label: 'Contacto', to: '/contacto' },
    ],
  },
  {
    title: 'Legal',
    links: [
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
            Armá tu PC sin miedo: recomendaciones claras, cada elección explicada
            y compatibilidad verificada antes de comprar.
          </p>
          <p className="copyright">
            © {new Date().getFullYear()} BuildSafe. Todos los derechos
            reservados.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="site-footer-col">
            <h3>{col.title}</h3>
            <ul>
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to}>
                    {link.label}
                    {link.pronto && (
                      <span className="footer-soon">Pronto</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
