import { Link, useLocation } from 'react-router-dom'

export function IndicePagina({ secciones }: {
  secciones: ReadonlyArray<{ id: string; etiqueta: string }>
}) {
  const { pathname, search, state } = useLocation()

  return (
    <nav className="indice-pagina" aria-label="En esta página">
      {secciones.map(({ id, etiqueta }) => (
        <Link key={id} to={{ pathname, search, hash: id }} state={state}>
          {etiqueta}
        </Link>
      ))}
    </nav>
  )
}
