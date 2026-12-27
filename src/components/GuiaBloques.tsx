import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { fmtPrecio } from '../lib/formato'
import type { BloquePublicacion } from '../lib/publicaciones'
import { NivelBadge } from '../builder-rapido/NivelBadge'
import { anotarTerminos } from '../lib/terminosLectura'
import { TextoConAyuda } from './TextoConAyuda'
import { TerminoTecnico } from './TerminoTecnico'
import { IconoInterfaz } from './IconoInterfaz'

interface ComponenteIncrustado {
  id: string
  name: string
  brand: string | null
  image_url: string | null
  current_price: number | null
  performance_tier: number | null
  component_types: { name: string; slug: string } | null
}

interface GuiaBloquesProps {
  bloques: BloquePublicacion[]
}

export function GuiaBloques({ bloques }: GuiaBloquesProps) {
  const location = useLocation()
  const ids = useMemo(
    () => [
      ...new Set(
        bloques
          .filter((b): b is Extract<BloquePublicacion, { type: 'component' }> => b.type === 'component')
          .map((b) => b.componentId),
      ),
    ],
    [bloques],
  )
  const idsKey = ids.join(',')
  const [componentes, setComponentes] = useState<Map<string, ComponenteIncrustado>>(
    () => new Map(),
  )

  useEffect(() => {
    if (ids.length === 0) {
      setComponentes(new Map())
      return
    }
    let stale = false
    void (async () => {
      const { data } = await supabase
        .from('components')
        .select(
          'id, name, brand, image_url, current_price, performance_tier, component_types ( name, slug )',
        )
        .in('id', ids)
      if (stale) return
      const mapa = new Map<string, ComponenteIncrustado>()
      for (const fila of (data ?? []) as unknown as ComponenteIncrustado[]) {
        mapa.set(fila.id, fila)
      }
      setComponentes(mapa)
    })()
    return () => {
      stale = true
    }
    // `ids` se reconstruye con cada render; `idsKey` es la identidad estable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey])

  if (bloques.length === 0) {
    return (
      <p className="guia-bloques-vacio">
        Esta guía todavía no tiene contenido publicado.
      </p>
    )
  }

  const vistos = new Set<string>()
  const explicar = (texto: string) => <TextoConAyuda fragmentos={anotarTerminos(texto, vistos)} />
  const contenido = bloques.map((bloque, i) => {
    switch (bloque.type) {
      case 'paragraph':
        return (
          <p key={i} className="guia-bloque-parrafo">
            {explicar(bloque.text)}
          </p>
        )
      case 'heading':
        return (
          <h2 key={i} className="guia-bloque-titulo">
            {bloque.text}
          </h2>
        )
      case 'list':
        return (
          <ul key={i} className="guia-bloque-lista">
            {bloque.items.map((item, j) => (
              <li key={j}>{explicar(item)}</li>
            ))}
          </ul>
        )
      case 'quote':
        return (
          <blockquote key={i} className="guia-bloque-cita">
            {explicar(bloque.text)}
          </blockquote>
        )
      case 'callout':
        return (
          <aside key={i} className="guia-callout">
            <IconoInterfaz nombre="info" />
            <p>{explicar(bloque.text)}</p>
          </aside>
        )
      case 'image':
        return (
          <figure key={i} className="guia-bloque-imagen">
            <img
              src={bloque.url}
              alt={bloque.alt || bloque.caption || 'Imagen de la guía'}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
            {bloque.caption && <figcaption>{explicar(bloque.caption)}</figcaption>}
          </figure>
        )
      case 'code':
        return (
          <pre key={i} className="guia-bloque-codigo">
            <code>{bloque.text}</code>
          </pre>
        )
      case 'component': {
        const comp = componentes.get(bloque.componentId)
        return (
          <div key={i} className="guia-componente">
            {comp ? (
              <>
                <div className="guia-componente-foto">
                  {comp.image_url ? (
                    <img
                      src={comp.image_url}
                      alt={comp.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <span className="material-symbols-outlined" aria-hidden="true">
                      memory
                    </span>
                  )}
                </div>
                <div className="guia-componente-info">
                  <span className="guia-componente-tipo">
                    {comp.component_types?.name ?? 'Componente'} · {comp.brand ?? 'Sin marca'}
                  </span>
                  <h3>{comp.name}</h3>
                  <div className="guia-componente-meta">
                    <strong>{fmtPrecio(comp.current_price)}</strong>
                    <NivelBadge tier={comp.performance_tier} />
                    {comp.performance_tier !== null && <TerminoTecnico termino="Nivel de rendimiento" soloIcono />}
                  </div>
                  {bloque.note && <p className="guia-componente-nota">{explicar(bloque.note)}</p>}
                  <Link
                    to={`/componente/${comp.id}`}
                    state={{ volver: `${location.pathname}${location.search}`, estado: location.state }}
                    className="guia-componente-link"
                  >
                    Ver ficha técnica
                    <span className="material-symbols-outlined" aria-hidden="true">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </>
            ) : (
              <div className="guia-componente-info">
                <span className="guia-componente-tipo">Componente del catálogo</span>
                <h3>Este componente ya no está disponible</h3>
                {bloque.note && <p className="guia-componente-nota">{explicar(bloque.note)}</p>}
              </div>
            )}
          </div>
        )
      }
    }
  })

  return (
    <div className="guia-bloques">
      {vistos.size > 0 && (
        <p className="social-nota guia-lectura-ayuda">
          <IconoInterfaz nombre="help" />
          <span>Selecciona una palabra subrayada para ver su significado.</span>
        </p>
      )}
      {contenido}
    </div>
  )
}
