import { Selector } from '../components/Selector'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { BIBLIOTECA } from '../lib/biblioteca'
import { AyudaContextual } from '../components/AyudaContextual'
import { Aviso } from '../components/Aviso'
import { useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useMontajesFeed } from '../hooks/useMontajes'
import { MontajeCard } from '../components/MontajeCard'
import {
  PROPOSITOS,
  mensajeErrorSocial,
  type Proposito,
} from '../lib/social'
import type { MontajeResumen } from '../lib/montajes'

type Orden = 'recientes' | 'populares' | 'valorados'

const FILTRO_PROPOSITO: { value: 'todos' | Proposito; label: string }[] = [
  { value: 'todos', label: 'Todos los propósitos' },
  ...PROPOSITOS.map((p) => ({ value: p.value, label: p.label })),
]

const ORDENES: { value: Orden; label: string }[] = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'populares', label: 'Más gustados' },
  { value: 'valorados', label: 'Mejor valorados' },
]

function fechaDe(montaje: MontajeResumen): number {
  const iso = montaje.build.published_at ?? montaje.build.created_at
  return new Date(iso).getTime()
}

export function MontajesPage({ guardados = false }: { guardados?: boolean }) {
  const [params] = useSearchParams()
  if (!guardados && params.get('tab') === 'guardados') {
    return <Navigate to={BIBLIOTECA.guardados} replace />
  }

  if (guardados) {
    return (
      <>
        <CabeceraPagina
          icono="bookmark"
          titulo="Montajes guardados"
          descripcion="Encontrá los montajes de la comunidad que marcaste para consultar más tarde. Estos marcadores son privados."
          acciones={<Link to="/montajes" className="btn btn-primary">Explorar montajes</Link>}
        />
        <AyudaContextual titulo="¿Cómo agrego o quito un montaje?">
          <p>En Montajes de la comunidad, seleccioná «Guardar» en una tarjeta. Para quitar solo el marcador, seleccioná «Guardado» en esa tarjeta o en el detalle del montaje.</p>
        </AyudaContextual>
        <ListadoMontajes guardados />
      </>
    )
  }

  return (
    <div className="social-page">
      <div className="container social-container">
        <CabeceraPagina
          icono="desktop_windows"
          titulo="Montajes de la comunidad"
          descripcion="Explorá las piezas, el precio estimado y las valoraciones de cada PC. Guardá los montajes que te sirvan de referencia."
          acciones={(
            <Link to={BIBLIOTECA.guardados} className="btn btn-ghost">
              <IconoInterfaz nombre="bookmark" /> Montajes guardados
            </Link>
          )}
        />
        <AyudaContextual titulo="¿Cómo encuentro un montaje para mi uso?">
          <p>Un montaje es una lista de piezas elegidas para armar una PC. El filtro «Propósito» indica para qué la pensó su autor.</p>
          <p>Elegí «Gaming» para jugar, «Oficina» para trabajar o estudiar, «Edición» para crear contenido o «Streaming» para transmitir en vivo.</p>
        </AyudaContextual>
        <ListadoMontajes guardados={false} />
      </div>
    </div>
  )
}

function ListadoMontajes({ guardados }: { guardados: boolean }) {
  const { user, showToast } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const proposito = FILTRO_PROPOSITO.find(({ value }) => value === params.get('proposito'))?.value ?? 'todos'
  const orden = ORDENES.find(({ value }) => value === params.get('orden'))?.value ?? 'recientes'
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  function cambiarFiltro(clave: 'proposito' | 'orden', valor: string, predeterminado: string) {
    const siguiente = new URLSearchParams(params)
    if (valor === predeterminado) siguiente.delete(clave)
    else siguiente.set(clave, valor)
    setParams(siguiente)
  }

  const [ocupadoId, setOcupadoId] = useState<string | null>(null)

  const {
    montajes,
    loading,
    error,
    likes,
    saves,
    refresh,
    toggleLike,
    toggleSave,
  } = useMontajesFeed(undefined, { soloGuardados: guardados })

  function pedirSesion() {
    navigate('/login', {
      state: { from: `${location.pathname}${location.search}` },
    })
  }

  const visibles = useMemo(() => {
    if (guardados) return montajes
    const filtrados = montajes.filter(
      (m) => proposito === 'todos' || m.build.purpose === proposito,
    )
    return [...filtrados].sort((a, b) => {
      if (orden === 'populares') {
        return (
          b.stats.like_count - a.stats.like_count ||
          b.stats.comment_count - a.stats.comment_count ||
          fechaDe(b) - fechaDe(a)
        )
      }
      if (orden === 'valorados') {
        return (
          b.stats.rating_avg - a.stats.rating_avg ||
          b.stats.rating_count - a.stats.rating_count ||
          fechaDe(b) - fechaDe(a)
        )
      }
      return fechaDe(b) - fechaDe(a)
    })
  }, [guardados, montajes, orden, proposito])

  async function accion(
    montaje: MontajeResumen,
    tipo: 'like' | 'save',
  ) {
    if (!user) {
      pedirSesion()
      return
    }
    setErrorAccion(null)
    setOcupadoId(montaje.build.id)
    try {
      if (tipo === 'like') {
        await toggleLike(montaje)
      } else {
        await toggleSave(montaje)
        showToast(saves.has(montaje.build.id) ? 'Montaje quitado de guardados' : 'Montaje guardado')
      }
    } catch (e) {
      setErrorAccion(mensajeErrorSocial(e))
    } finally {
      setOcupadoId(null)
    }
  }

  return (
    <>
      {!guardados && (
        <div className="montajes-filtros" role="group" aria-label="Filtros de montajes">
          <div className="montajes-filtro">
            <label htmlFor="montajes-proposito">Propósito</label>
            <Selector
              id="montajes-proposito"
              value={proposito}
              onChange={(e) => cambiarFiltro('proposito', e.target.value, 'todos')}
            >
              {FILTRO_PROPOSITO.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Selector>
          </div>
          <div className="montajes-filtro">
            <label htmlFor="montajes-orden">Ordenar por</label>
            <Selector
              id="montajes-orden"
              value={orden}
              onChange={(e) => cambiarFiltro('orden', e.target.value, 'recientes')}
            >
              {ORDENES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Selector>
          </div>
        </div>
      )}

      {errorAccion && (
        <Aviso tipo="error" className="social-alerta">
          {errorAccion}
        </Aviso>
      )}

      {error ? (
        <div className="social-vacio social-vacio-error" role="alert">
          <span className="material-symbols-outlined" aria-hidden="true">
            error
          </span>
          <h2>No pudimos cargar los montajes</h2>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={refresh}>
            Reintentar
          </button>
        </div>
      ) : loading ? (
        <div className="montajes-grid" aria-busy="true" aria-label="Cargando montajes">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="montaje-card montaje-skeleton">
              <div className="skeleton montaje-skeleton-portada" />
              <div className="montaje-cuerpo">
                <div className="skeleton montaje-skeleton-linea" />
                <div className="skeleton montaje-skeleton-linea corta" />
                <div className="skeleton montaje-skeleton-linea" />
              </div>
            </div>
          ))}
        </div>
      ) : montajes.length === 0 ? (
        <div className="social-vacio">
          <span className="material-symbols-outlined" aria-hidden="true">
            {guardados ? 'bookmark_border' : 'desktop_windows'}
          </span>
          <h2>
            {guardados
              ? 'Todavía no guardaste ningún montaje'
              : 'Todavía no hay montajes públicos'}
          </h2>
          <p>
            {guardados
              ? 'Usá «Guardar» en cualquier montaje de la comunidad para volver a encontrarlo acá.'
              : 'Cuando alguien publique una configuración desde su perfil, aparecerá acá.'}
          </p>
          {!guardados && (
            <div className="social-vacio-acciones">
              <Link to="/builder" className="btn btn-primary">
                Armar mi PC
              </Link>
              <Link to="/perfil" className="btn btn-ghost">
                Ir a mi perfil
              </Link>
            </div>
          )}
        </div>
      ) : visibles.length === 0 ? (
        <div className="social-vacio">
          <span className="material-symbols-outlined" aria-hidden="true">
            filter_alt_off
          </span>
          <h2>No hay montajes con ese filtro</h2>
          <p>Elegí otro propósito o volvé a ver todos los montajes.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => cambiarFiltro('proposito', 'todos', 'todos')}
          >
            Ver todos los propósitos
          </button>
        </div>
      ) : (
        <>
          <p className="social-conteo">
            {visibles.length}{' '}
            {visibles.length === 1 ? 'montaje' : 'montajes'}
            {!guardados && sufijoProposito(proposito)}
          </p>
          <div className="montajes-grid">
            {visibles.map((montaje) => (
              <MontajeCard
                key={montaje.build.id}
                montaje={montaje}
                desdeGuardados={guardados}
                liked={likes.has(montaje.build.id)}
                saved={saves.has(montaje.build.id)}
                ocupado={ocupadoId === montaje.build.id}
                onLike={() => void accion(montaje, 'like')}
                onSave={() => void accion(montaje, 'save')}
                onRequiereSesion={pedirSesion}
              />
            ))}
          </div>
        </>
      )}
    </>
  )
}

function sufijoProposito(proposito: 'todos' | Proposito): string {
  if (proposito === 'todos') return ''
  const label = PROPOSITOS.find((p) => p.value === proposito)?.label
  return label ? ` · ${label}` : ''
}
