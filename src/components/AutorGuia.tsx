import { Link } from 'react-router-dom'
import type { Perfil } from '../hooks/usePerfil'
import { RUTA_GUIAS_EQUIPO } from '../lib/guiasEquipo'
import { nombreUsuario, nombreVisible } from '../lib/social'
import { Avatar } from './Avatar'
import { IconoInterfaz } from './IconoInterfaz'

interface AutorGuiaProps {
  autor: Perfil | null
  equipo: boolean
  variante: 'tarjeta' | 'cabecera' | 'firma'
}

const PRESENTACIONES = {
  tarjeta: { clase: 'guia-card-autor-link', tamano: 24 },
  cabecera: { clase: 'guia-detalle-autor', tamano: 34 },
  firma: { clase: 'guia-detalle-firma', tamano: 40 },
}

export function AutorGuia({ autor, equipo, variante }: AutorGuiaProps) {
  const { clase, tamano } = PRESENTACIONES[variante]
  const nombre = autor ? nombreVisible(autor) : equipo ? 'Equipo BuildSafe' : 'Autor no disponible'
  const destino = autor?.username
    ? `/perfil/${encodeURIComponent(autor.username)}`
    : equipo ? RUTA_GUIAS_EQUIPO : null

  const contenido = (
    <>
      {autor ? <Avatar perfil={autor} tamano={tamano} /> : (
        <span className={`guia-equipo-avatar${variante === 'tarjeta' ? '' : ' guia-equipo-avatar-grande'}`} aria-hidden="true">
          <IconoInterfaz nombre={equipo ? 'verified' : 'menu_book'} />
        </span>
      )}
      <span>
        {variante === 'firma' && 'Escrito por '}
        <strong>{nombre}</strong>
        {variante === 'cabecera' && autor && <small>{nombreUsuario(autor)}</small>}
        {variante === 'cabecera' && equipo && <small>Ver guías del equipo</small>}
      </span>
    </>
  )

  return destino
    ? <Link to={destino} className={clase}>{contenido}</Link>
    : <span className={clase}>{contenido}</span>
}
