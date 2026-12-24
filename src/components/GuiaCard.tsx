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

interface GuiaCardProps {
  item: GuiaFeedItem
  mostrarEstado?: boolean
  acciones?: ReactNode
}

export function GuiaCard({ item, mostrarEstado = false, acciones }: GuiaCardProps) {
  const { publicacion, autor, categoria, comentarios } = item
  const pub = publicacion as PublicacionResumen
  const bloques = normalizarBloques(pub.content)
  const minutos = minutosLectura(bloques)
  const fecha = pub.published_at ?? pub.created_at
  const autorNombre = autor ? nombreVisible(autor) : 'Equipo BuildSafe'

  return (
    <article className="guia-card">
      <Link
        to={`/guias/${pub.slug}`}
        className="guia-portada"
        aria-label={`Leer ${pub.title}`}
      >
        {pub.cover_url ? (
          <img
            src={pub.cover_url}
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
          <Link to={`/guias/${pub.slug}`}>{pub.title}</Link>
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
                <span className="material-symbols-outlined">verified</span>
              </span>
              <span>{autorNombre}</span>
            </span>
          )}
        </div>

        <div className="guia-card-meta">
          <span>
            <span className="material-symbols-outlined" aria-hidden="true">
              calendar_today
            </span>
            {fechaCorta(fecha)}
          </span>
          <span>
            <span className="material-symbols-outlined" aria-hidden="true">
              schedule
            </span>
            {minutos} min de lectura
          </span>
          <span>
            <span className="material-symbols-outlined" aria-hidden="true">
              forum
            </span>
            {comentarios} {comentarios === 1 ? 'comentario' : 'comentarios'}
          </span>
        </div>

        {acciones && <div className="guia-card-acciones">{acciones}</div>}
      </div>
    </article>
  )
}
