import { useEffect, useState } from 'react'
import { metaCategoria, type CategoriaSlug } from '../lib/compat-local'
import { fotoUrl } from './fotos'

type Tamano = 'xs' | 'sm' | 'md' | 'lg'

interface ComponenteFotoProps {
  nombre: string
  url: string | null | undefined
  slug: CategoriaSlug
  tamano?: Tamano
  className?: string
}

const ANCHO: Record<Tamano, number> = { xs: 160, sm: 200, md: 400, lg: 640 }

/**
 * Miniatura de un componente con fallback al icono de su categoría.
 * Las imágenes se cargan de forma diferida y sin referrer (CDN de SoloTodo).
 */
export function ComponenteFoto({
  nombre,
  url,
  slug,
  tamano = 'sm',
  className,
}: ComponenteFotoProps) {
  const [fallo, setFallo] = useState(false)
  const [cargada, setCargada] = useState(false)
  const src = fotoUrl(url, ANCHO[tamano])

  useEffect(() => {
    setFallo(false)
    setCargada(false)
  }, [src])

  const icono = (
    <span
      className="avanzado-foto-placeholder material-symbols-outlined"
      aria-hidden="true"
    >
      {metaCategoria(slug).icono}
    </span>
  )

  return (
    <span
      className={`avanzado-foto avanzado-foto-${tamano}${className ? ` ${className}` : ''}`}
    >
      {src && !fallo && (
        <img
          src={src}
          alt={nombre}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setCargada(true)}
          onError={() => setFallo(true)}
        />
      )}
      {(!src || fallo || !cargada) && icono}
    </span>
  )
}
