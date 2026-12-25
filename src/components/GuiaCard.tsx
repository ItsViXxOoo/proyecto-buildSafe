import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ETIQUETA_KIND,
  fechaCorta,
  minutosLectura,
  normalizarBloques,
  type PublicacionResumen,
} from '../lib/publicaciones'
import { nombreVisible } from '../lib/social'
import type { GuiaFeedItem } from '../hooks/usePublicaciones'
import { Avatar } from './Avatar'
import { BIBLIOTECA } from '../lib/biblioteca'
import { guiaDelEquipo } from '../lib/guiasEquipo'
import { IconoInterfaz } from './IconoInterfaz'

interface GuiaCardProps {
  item: GuiaFeedItem
  mostrarEstado?: boolean
  acciones?: ReactNode
  desdeMisGuias?: boolean
}

export function GuiaCard({ item, mostrarEstado = false, acciones, desdeMisGuias = false }: GuiaCardProps) {
  const { publicacion, autor, categoria, comentarios } = item
  const pub = publicacion as PublicacionResumen
  const guiaEquipo = guiaDelEquipo(pub)
  const portada = pub.cover_url || guiaEquipo?.portada
  const bloques = [...normalizarBloques(pub.content), ...(guiaEquipo?.repaso ?? [])]
  const minutos = minutosLectura(bloques)
  const fecha = pub.published_at ?? pub.created_at
  const autorNombre = autor ? nombreVisible(autor) : 'Equipo BuildSafe'
  const estadoEnlace = desdeMisGuias ? { origen: BIBLIOTECA.guias } : undefined

  return (
    <article className="guia-card">
      <Link
        to={`/guias/${pub.slug}`}
        state={estadoEnlace}
        className="guia-portada"
        aria-label={`Leer ${pub.title}`}
      >
        {portada ? (
          <img
            src={portada}
            alt=""
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        ) : (
          <span className="guia-portada-vacia" aria-hidden="true">
            <span className="material-symbols-outlined">menu_book</span>
          </span>
        )}
        <span className="guia-card-cat">
          {categoria?.name ?? ETIQUETA_KIND[pub.kind] ?? 'Guía'}
        </span>
        {(mostrarEstado || !pub.is_published) && (
          <span
            className={`guia-pill ${pub.is_published ? 'publicada' : 'borrador'}`}
          >
            {pub.is_published ? 'Publicada' : 'Borrador'}
          </span>
        )}
      </Link>

      <div className="guia-card-body">
        <h3 className="guia-card-titulo">
          <Link to={`/guias/${pub.slug}`} state={estadoEnlace}>{pub.title}</Link>
        </h3>
        {pub.summary && <p className="guia-card-resumen">{pub.summary}</p>}

        <div className="guia-card-autor">
          {autor?.username ? (
            <Link to={`/perfil/${autor.username}`} className="guia-card-autor-link">
              <Avatar perfil={autor} tamano={24} />
              <span>{autorNombre}</span>
            </Link>
          ) : (
            <span className="guia-card-autor-link">
              <span className="guia-equipo-avatar" aria-hidden="true">
                <IconoInterfaz nombre="verified" />
              </span>
              <span>{autorNombre}</span>
            </span>
          )}
        </div>

        <div className="guia-card-meta">
          <span>
            <IconoInterfaz nombre="calendar_today" />
            {fechaCorta(fecha)}
          </span>
          <span>
            <IconoInterfaz nombre="schedule" />
            {minutos} min de lectura
          </span>
          <span>
            <IconoInterfaz nombre="forum" />
            {comentarios} {comentarios === 1 ? 'comentario' : 'comentarios'}
          </span>
        </div>

        {acciones && <div className="guia-card-acciones">{acciones}</div>}
      </div>
    </article>
  )
}
