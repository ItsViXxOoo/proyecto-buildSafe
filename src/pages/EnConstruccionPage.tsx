import { Link, useLocation, useParams } from 'react-router-dom'
import { SECCIONES, esSeccionId, type SeccionId } from '../lib/secciones'

type Props = {
  seccion?: SeccionId
  generica?: boolean
}

export function EnConstruccionPage({ seccion, generica = false }: Props) {
  const { seccion: seccionParam } = useParams()
  const location = useLocation()
  const slugRuta = location.pathname.split('/').filter(Boolean)[0]

  const id =
    seccion ??
    (esSeccionId(seccionParam)
      ? seccionParam
      : esSeccionId(slugRuta)
        ? slugRuta
        : undefined)
  const info = id ? SECCIONES[id] : null
  const mostrarSeccion = Boolean(info) && !generica

  return (
    <div className="en-construccion">
      <div className="en-construccion-card">
        <span
          className="material-symbols-outlined en-construccion-icono"
          aria-hidden="true"
        >
          construction
        </span>
        <span className="en-construccion-badge">En construcción</span>
        <h1>
          {mostrarSeccion && info
            ? info.nombre
            : 'Esta página todavía no está disponible'}
        </h1>
        <p>
          {mostrarSeccion && info
            ? info.descripcion
            : 'No encontramos esta página. Puedes volver al inicio o armar tu PC con nosotros.'}
        </p>
        <div className="en-construccion-acciones">
          <Link to="/builder" className="btn btn-primary">
            Armar mi PC
          </Link>
          <Link to="/" className="btn btn-ghost">
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  )
}
