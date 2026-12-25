import { useState } from 'react'
import { fotoUrl } from '../builder-avanzado/fotos'
import { IconoInterfaz } from './IconoInterfaz'
import './selector.css'

export function FotoCatalogo({ url }: { url?: string | null }) {
  const src = fotoUrl(url, 120)
  const [fallida, setFallida] = useState<string | null>(null)

  return (
    <span className="foto-catalogo" aria-hidden="true">
      {src && src !== fallida ? (
        <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setFallida(src)} />
      ) : <IconoInterfaz nombre="memory" />}
    </span>
  )
}
