import { Selector } from '../components/Selector'
import { SelectorCatalogo } from '../components/SelectorCatalogo'
import { BIBLIOTECA } from '../lib/biblioteca'
import { Aviso } from '../components/Aviso'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { IconoInterfaz } from '../components/IconoInterfaz'
import { IndicePagina } from '../components/IndicePagina'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import type { Json } from '../../supabase/database.types'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { useComponents } from '../hooks/useComponents'
import {
  fetchCategoriasPublicacion,
  fetchGuiaPorId,
  type CategoriaPublicacion,
} from '../hooks/usePublicaciones'
import {
  BLOQUES_EDITOR,
  bloqueVacio,
  mensajeErrorPublicacion,
  normalizarBloques,
  subirImagenPublicacion,
  type BloquePublicacion,
  type BloqueTipo,
} from '../lib/publicaciones'
import { fmtPrecio } from '../lib/formato'
import { NivelBadge } from '../builder-rapido/NivelBadge'
import { ConfirmDialog } from '../components/ConfirmDialog'
import type { Componente, TipoComponente } from '../lib/catalogo'

const KINDS = [
  { value: 'guia', label: 'Guía' },
  { value: 'analisis', label: 'Análisis' },
  { value: 'noticia', label: 'Noticia' },
  { value: 'blog', label: 'Blog' },
] as const

type Kind = (typeof KINDS)[number]['value']

function esKind(valor: string): valor is Kind {
  return KINDS.some((k) => k.value === valor)
}

function metaBloque(type: BloqueTipo) {
  return BLOQUES_EDITOR.find((b) => b.type === type) ?? BLOQUES_EDITOR[0]
}

function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor,
  )
}

interface GrupoComponentes {
  tipo: TipoComponente
  items: Componente[]
}

interface BloqueEditorProps {
  bloque: BloquePublicacion
  index: number
  total: number
  grupos: GrupoComponentes[]
  catalogoLoading: boolean
  catalogoError: string | null
  componentePorId: Map<string, Componente>
  subiendoImagen: boolean
  onCambiar: (bloque: BloquePublicacion) => void
  onMover: (direccion: -1 | 1) => void
  onEliminar: () => void
  onSubirImagen: (archivo: File) => void
}

function BloqueEditor({
  bloque,
  index,
  total,
  grupos,
  catalogoLoading,
  catalogoError,
  componentePorId,
  subiendoImagen,
  onCambiar,
  onMover,
  onEliminar,
  onSubirImagen,
}: BloqueEditorProps) {
  const meta = metaBloque(bloque.type)
  const numero = index + 1

  function elegirImagen(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onSubirImagen(file)
  }

  return (
    <article className="editor-bloque">
      <header className="editor-bloque-cab">
        <span className="editor-bloque-tipo">
          <span className="material-symbols-outlined" aria-hidden="true">
            {meta.icono}
          </span>
          <span>
            <strong>{meta.label}</strong>
            <small>Bloque {numero}</small>
          </span>
        </span>
        <div className="editor-bloque-controles">
          <button
            type="button"
            className="editor-icono-btn"
            onClick={() => onMover(-1)}
            disabled={index === 0}
            aria-label={`Subir bloque ${numero}`}
            title="Subir"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_upward
            </span>
          </button>
          <button
            type="button"
            className="editor-icono-btn"
            onClick={() => onMover(1)}
            disabled={index === total - 1}
            aria-label={`Bajar bloque ${numero}`}
            title="Bajar"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_downward
            </span>
          </button>
          <button
            type="button"
            className="editor-icono-btn peligro"
            onClick={onEliminar}
            aria-label={`Eliminar bloque ${numero}`}
            title="Eliminar"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              delete
            </span>
          </button>
        </div>
      </header>

      <div className="editor-bloque-cuerpo">
        {bloque.type === 'paragraph' && (
          <textarea
            className="editor-textarea"
            rows={4}
            value={bloque.text}
            onChange={(e) => onCambiar({ ...bloque, text: e.target.value })}
            placeholder="Escribe un párrafo claro y directo..."
            aria-label={`Texto del párrafo (bloque ${numero})`}
          />
        )}

        {bloque.type === 'heading' && (
          <input
            type="text"
            className="editor-input"
            value={bloque.text}
            onChange={(e) => onCambiar({ ...bloque, text: e.target.value })}
            placeholder="Subtítulo de la sección"
            aria-label={`Subtítulo (bloque ${numero})`}
          />
        )}

        {bloque.type === 'quote' && (
          <textarea
            className="editor-textarea"
            rows={2}
            value={bloque.text}
            onChange={(e) => onCambiar({ ...bloque, text: e.target.value })}
            placeholder="Una frase destacada..."
            aria-label={`Cita (bloque ${numero})`}
          />
        )}

        {bloque.type === 'callout' && (
          <textarea
            className="editor-textarea"
            rows={2}
            value={bloque.text}
            onChange={(e) => onCambiar({ ...bloque, text: e.target.value })}
            placeholder="Un dato o consejo que conviene resaltar..."
            aria-label={`Aviso (bloque ${numero})`}
          />
        )}

        {bloque.type === 'code' && (
          <textarea
            className="editor-textarea editor-code"
            rows={4}
            value={bloque.text}
            onChange={(e) => onCambiar({ ...bloque, text: e.target.value })}
            placeholder="Comandos, configuraciones o valores de ejemplo"
            spellCheck={false}
            aria-label={`Código (bloque ${numero})`}
          />
        )}

        {bloque.type === 'list' && (
          <div className="editor-lista">
            {bloque.items.map((item, j) => (
              <div className="editor-lista-fila" key={j}>
                <span className="editor-lista-punto" aria-hidden="true">
                  {j + 1}
                </span>
                <input
                  type="text"
                  className="editor-input"
                  value={item}
                  onChange={(e) => {
                    const items = bloque.items.map((v, k) => (k === j ? e.target.value : v))
                    onCambiar({ ...bloque, items })
                  }}
                  placeholder={`Elemento ${j + 1}`}
                  aria-label={`Elemento ${j + 1} de la lista (bloque ${numero})`}
                />
                <button
                  type="button"
                  className="editor-icono-btn peligro"
                  onClick={() =>
                    onCambiar({
                      ...bloque,
                      items: bloque.items.filter((_, k) => k !== j),
                    })
                  }
                  disabled={bloque.items.length <= 1}
                  aria-label={`Quitar elemento ${j + 1}`}
                  title="Quitar elemento"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onCambiar({ ...bloque, items: [...bloque.items, ''] })}
              disabled={bloque.items.length >= 40}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                add
              </span>
              Agregar elemento
            </button>
          </div>
        )}

        {bloque.type === 'image' && (
          <div className="editor-imagen">
            <div className="editor-imagen-preview">
              {bloque.url ? (
                <img
                  src={bloque.url}
                  alt={bloque.alt || ''}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <span className="material-symbols-outlined" aria-hidden="true">
                  image
                </span>
              )}
            </div>
            <div className="editor-imagen-campos">
              <div className="editor-campo">
                <label className="editor-label">Imagen</label>
                <div className="editor-imagen-acciones">
                  <label className="btn btn-ghost btn-sm editor-file-btn">
                    <span
                      className={`material-symbols-outlined${subiendoImagen ? ' icon-spin' : ''}`}
                      aria-hidden="true"
                    >
                      {subiendoImagen ? 'autorenew' : 'upload'}
                    </span>
                    {subiendoImagen ? 'Subiendo...' : 'Subir imagen'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif"
                      onChange={elegirImagen}
                      disabled={subiendoImagen}
                    />
                  </label>
                  {bloque.url && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onCambiar({ ...bloque, url: '' })}
                      disabled={subiendoImagen}
                    >
                      Quitar imagen
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  className="editor-input"
                  value={bloque.url}
                  onChange={(e) => onCambiar({ ...bloque, url: e.target.value })}
                  placeholder="https://..."
                  aria-label={`URL de la imagen (bloque ${numero})`}
                />
                <p className="editor-helper">
                  Se sube al almacenamiento de BuildSafe (PNG, JPG, WebP o AVIF,
                  máximo 5 MB) o pega una URL https://.
                </p>
              </div>
              <div className="editor-dos-columnas">
                <div className="editor-campo">
                  <label className="editor-label">Texto alternativo</label>
                  <input
                    type="text"
                    className="editor-input"
                    value={bloque.alt ?? ''}
                    onChange={(e) => onCambiar({ ...bloque, alt: e.target.value })}
                    placeholder="Descripción breve de la imagen"
                    aria-label={`Texto alternativo de la imagen (bloque ${numero})`}
                  />
                </div>
                <div className="editor-campo">
                  <label className="editor-label">Pie de imagen</label>
                  <input
                    type="text"
                    className="editor-input"
                    value={bloque.caption ?? ''}
                    onChange={(e) =>
                      onCambiar({ ...bloque, caption: e.target.value })
                    }
                    placeholder="Opcional"
                    aria-label={`Pie de imagen (bloque ${numero})`}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {bloque.type === 'component' && (
          <div className="editor-componente">
            <div className="editor-campo">
              <label className="editor-label">Componente del catálogo</label>
              {catalogoError ? (
                <Aviso tipo="error">
                  No pudimos cargar el catálogo: {catalogoError}
                </Aviso>
              ) : catalogoLoading ? (
                <p className="editor-helper">Cargando catálogo de componentes…</p>
              ) : (
                <SelectorCatalogo
                  value={bloque.componentId}
                  onChange={(componentId) => onCambiar({ ...bloque, componentId })}
                  etiqueta={`Componente del catálogo (bloque ${numero})`}
                  opciones={[
                    { value: '', label: 'Sin componente' },
                    ...(bloque.componentId && !componentePorId.has(bloque.componentId)
                      ? [{ value: bloque.componentId, label: 'Componente no disponible en el catálogo activo' }]
                      : []),
                    ...grupos.flatMap(({ tipo, items }) => items.map((comp) => ({
                      value: comp.id, label: comp.name, detalle: [comp.brand, tipo.name].filter(Boolean).join(' · '),
                      foto: comp.image_url,
                    }))),
                  ]}
                />
              )}
            </div>

            {(() => {
              const comp = componentePorId.get(bloque.componentId)
              if (!comp) return null
              return (
                <div className="editor-componente-elegido">
                  <div className="editor-componente-foto">
                    {comp.image_url ? (
                      <img src={comp.image_url} alt="" loading="lazy" />
                    ) : (
                      <span className="material-symbols-outlined" aria-hidden="true">
                        memory
                      </span>
                    )}
                  </div>
                  <div>
                    <strong>{comp.name}</strong>
                    <span>
                      {comp.brand ?? 'Sin marca'} · {fmtPrecio(comp.current_price)}
                    </span>
                    <NivelBadge tier={comp.performance_tier} />
                  </div>
                </div>
              )
            })()}

            <div className="editor-campo">
              <label className="editor-label">Nota (opcional)</label>
              <input
                type="text"
                className="editor-input"
                value={bloque.note ?? ''}
                onChange={(e) => onCambiar({ ...bloque, note: e.target.value })}
                placeholder="Por qué lo recomiendas o qué tener en cuenta"
                maxLength={500}
                aria-label={`Nota del componente (bloque ${numero})`}
              />
              <p className="editor-helper">
                Se incrusta una ficha resumida del catálogo con precio y nivel de
                rendimiento.
              </p>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

export function GuiaEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, showToast } = useAuth()
  const {
    components,
    types,
    loading: catalogoLoading,
    error: catalogoError,
  } = useComponents()

  const [categorias, setCategorias] = useState<CategoriaPublicacion[]>([])
  const [cargandoGuia, setCargandoGuia] = useState(Boolean(id))
  const [errorCarga, setErrorCarga] = useState<string | null>(null)

  const [titulo, setTitulo] = useState('')
  const [resumen, setResumen] = useState('')
  const [kind, setKind] = useState<Kind>('guia')
  const [categoriaId, setCategoriaId] = useState('')
  const [portada, setPortada] = useState<string | null>(null)
  const [bloques, setBloques] = useState<BloquePublicacion[]>(() => [
    bloqueVacio('paragraph'),
  ])

  const [slugActual, setSlugActual] = useState<string | null>(null)
  const [publicada, setPublicada] = useState(false)
  const [guardando, setGuardando] = useState<
    'guardar' | 'publicar' | 'despublicar' | null
  >(null)
  const [subiendoPortada, setSubiendoPortada] = useState(false)
  const [subiendoBloque, setSubiendoBloque] = useState<number | null>(null)
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const [porEliminar, setPorEliminar] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)

  useEffect(() => {
    if (errorGeneral) errorRef.current?.focus({ preventScroll: true })
  }, [errorGeneral])

  useEffect(() => {
    let stale = false
    void (async () => {
      try {
        const cats = await fetchCategoriasPublicacion()
        if (stale) return
        setCategorias(cats)
        setCategoriaId((prev) => prev || cats[0]?.id || '')
        if (id) {
          const pub = await fetchGuiaPorId(id)
          if (stale) return
          if (!pub) {
            setErrorCarga(
              'No encontramos la guía o no tienes permisos para editarla.',
            )
            return
          }
          setTitulo(pub.title)
          setResumen(pub.summary)
          setKind(esKind(pub.kind) ? pub.kind : 'guia')
          setCategoriaId(pub.category_id)
          setPortada(pub.cover_url ?? null)
          const normalizados = normalizarBloques(pub.content)
          setBloques(
            normalizados.length > 0 ? normalizados : [bloqueVacio('paragraph')],
          )
          setSlugActual(pub.slug)
          setPublicada(pub.is_published)
        }
      } catch (e) {
        if (!stale) {
          setErrorCarga(
            e instanceof Error ? e.message : 'No pudimos cargar los datos del editor.',
          )
        }
      } finally {
        if (!stale) setCargandoGuia(false)
      }
    })()
    return () => {
      stale = true
    }
  }, [id])

  const grupos = useMemo(() => {
    const porTipo = new Map<string, Componente[]>()
    for (const comp of components) {
      const lista = porTipo.get(comp.type_id)
      if (lista) lista.push(comp)
      else porTipo.set(comp.type_id, [comp])
    }
    return types
      .map((tipo) => ({ tipo, items: porTipo.get(tipo.id) ?? [] }))
      .filter((g) => g.items.length > 0)
  }, [components, types])

  const componentePorId = useMemo(
    () => new Map(components.map((c) => [c.id, c])),
    [components],
  )

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: id ? `/guias/editor/${id}` : '/guias/editor' }}
        replace
      />
    )
  }

  if (cargandoGuia && id) {
    return (
      <div className="social-page editor-page">
        <div className="container editor-container" aria-busy="true">
          <div className="skeleton detalle-skeleton-barra" />
          <div className="detalle-card">
            <div className="skeleton detalle-skeleton-titulo" />
            <div className="skeleton detalle-skeleton-linea" />
            <div className="skeleton detalle-skeleton-linea ancha" />
          </div>
        </div>
      </div>
    )
  }

  if (errorCarga) {
    return (
      <div className="social-page">
        <div className="container social-container">
          <div className="social-vacio social-vacio-error" role="alert">
            <span className="material-symbols-outlined" aria-hidden="true">
              error
            </span>
            <h1>No pudimos abrir el editor</h1>
            <p>{errorCarga}</p>
            <div className="social-vacio-acciones">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                Reintentar
              </button>
              <Link to={BIBLIOTECA.guias} className="btn btn-ghost">
                Volver a mis guías
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const ocupado =
    guardando !== null || subiendoPortada || subiendoBloque !== null

  function actualizarBloque(indice: number, siguiente: BloquePublicacion) {
    setBloques((prev) => prev.map((b, i) => (i === indice ? siguiente : b)))
  }

  function moverBloque(indice: number, direccion: -1 | 1) {
    setBloques((prev) => {
      const destino = indice + direccion
      if (destino < 0 || destino >= prev.length) return prev
      const copia = [...prev]
      ;[copia[indice], copia[destino]] = [copia[destino], copia[indice]]
      return copia
    })
  }

  function eliminarBloque(indice: number) {
    setBloques((prev) => prev.filter((_, i) => i !== indice))
  }

  function agregarBloque(type: BloqueTipo) {
    setErrorGeneral(null)
    setBloques((prev) => {
      if (prev.length >= 60) {
        setErrorGeneral('Una guía puede tener hasta 60 bloques.')
        return prev
      }
      return [...prev, bloqueVacio(type)]
    })
  }

  async function subirPortada(archivo: File) {
    if (!user) return
    setErrorGeneral(null)
    setSubiendoPortada(true)
    try {
      const url = await subirImagenPublicacion(archivo, user.id, 'guia-portada')
      setPortada(url)
    } catch (e) {
      setErrorGeneral(
        e instanceof Error ? e.message : 'No pudimos subir la portada.',
      )
    } finally {
      setSubiendoPortada(false)
    }
  }

  async function subirImagenBloque(indice: number, archivo: File) {
    if (!user) return
    setErrorGeneral(null)
    setSubiendoBloque(indice)
    try {
      const url = await subirImagenPublicacion(archivo, user.id, 'guia-bloque')
      setBloques((prev) =>
        prev.map((b, i) =>
          i === indice && b.type === 'image' ? { ...b, url } : b,
        ),
      )
    } catch (e) {
      setErrorGeneral(
        e instanceof Error ? e.message : 'No pudimos subir la imagen.',
      )
    } finally {
      setSubiendoBloque(null)
    }
  }

  function validarBloques(): BloquePublicacion[] | null {
    const salida: BloquePublicacion[] = []
    for (let i = 0; i < bloques.length; i += 1) {
      const b = bloques[i]
      const numero = i + 1
      if (b.type === 'list') {
        const items = b.items.map((s) => s.trim()).filter(Boolean)
        if (items.length === 0) continue
        if (items.length > 40) {
          setErrorGeneral(
            `La lista del bloque ${numero} no puede tener más de 40 elementos.`,
          )
          return null
        }
        if (items.some((s) => s.length > 500)) {
          setErrorGeneral(
            `Un elemento de la lista del bloque ${numero} supera los 500 caracteres.`,
          )
          return null
        }
        salida.push({ type: 'list', items })
        continue
      }
      if (b.type === 'image') {
        const url = b.url.trim()
        const alt = (b.alt ?? '').trim()
        const caption = (b.caption ?? '').trim()
        if (!url) {
          if (alt || caption) {
            setErrorGeneral(
              `El bloque de imagen ${numero} necesita una URL válida que empiece con https://.`,
            )
            return null
          }
          continue
        }
        if (!/^https:\/\//i.test(url) || url.length > 500) {
          setErrorGeneral(
            `La imagen del bloque ${numero} debe usar una URL https:// de hasta 500 caracteres.`,
          )
          return null
        }
        salida.push({ type: 'image', url, alt, caption })
        continue
      }
      if (b.type === 'component') {
        const componentId = b.componentId.trim()
        const note = (b.note ?? '').trim()
        if (!componentId) {
          if (note) {
            setErrorGeneral(
              `Elige un componente en el bloque ${numero} o elimina el bloque.`,
            )
            return null
          }
          continue
        }
        if (!esUuid(componentId)) {
          setErrorGeneral(`El componente del bloque ${numero} no es válido.`)
          return null
        }
        salida.push({ type: 'component', componentId, note })
        continue
      }
      if (b.type === 'code') {
        if (!b.text.trim()) continue
        if (b.text.length > 8000) {
          setErrorGeneral(
            `El bloque de código ${numero} supera los 8000 caracteres.`,
          )
          return null
        }
        salida.push({ type: 'code', text: b.text })
        continue
      }
      const text = b.text.trim()
      if (!text) continue
      if (text.length > 4000) {
        setErrorGeneral(`El bloque ${numero} supera los 4000 caracteres.`)
        return null
      }
      if (b.type === 'heading') salida.push({ type: 'heading', text })
      else if (b.type === 'quote') salida.push({ type: 'quote', text })
      else if (b.type === 'callout') salida.push({ type: 'callout', text })
      else salida.push({ type: 'paragraph', text })
    }
    if (salida.length === 0) {
      setErrorGeneral('Agrega al menos un bloque con contenido antes de guardar.')
      return null
    }
    if (salida.length > 60) {
      setErrorGeneral('Una guía puede tener hasta 60 bloques.')
      return null
    }
    if (JSON.stringify(salida).length > 200000) {
      setErrorGeneral('La guía es demasiado extensa. Reduce su contenido.')
      return null
    }
    return salida
  }

  async function guardar(destinoPublicada: boolean) {
    if (!user || ocupado) return
    setErrorGeneral(null)

    const tituloLimpio = titulo.trim()
    if (tituloLimpio.length < 5 || tituloLimpio.length > 140) {
      setErrorGeneral('El título debe tener entre 5 y 140 caracteres.')
      return
    }
    const resumenLimpio = resumen.trim()
    if (resumenLimpio.length > 360) {
      setErrorGeneral('El resumen no puede superar los 360 caracteres.')
      return
    }
    if (!categoriaId) {
      setErrorGeneral('Elige una categoría para la guía.')
      return
    }
    const portadaLimpia = portada?.trim() || null
    if (portadaLimpia && portadaLimpia.length > 500) {
      setErrorGeneral('La URL de la portada no puede superar los 500 caracteres.')
      return
    }
    const bloquesLimpios = validarBloques()
    if (!bloquesLimpios) return

    const accion: 'guardar' | 'publicar' | 'despublicar' =
      destinoPublicada === publicada
        ? 'guardar'
        : destinoPublicada
          ? 'publicar'
          : 'despublicar'
    setGuardando(accion)

    const payload = {
      title: tituloLimpio,
      summary: resumenLimpio,
      kind,
      category_id: categoriaId,
      cover_url: portadaLimpia,
      content: bloquesLimpios as unknown as Json,
      is_published: destinoPublicada,
    }

    try {
      if (id) {
        const { data, error: err } = await supabase
          .from('publications')
          .update(payload)
          .eq('id', id)
          .select('slug')
          .maybeSingle()
        if (err) throw err
        const slug = data?.slug ?? slugActual
        if (destinoPublicada && !publicada) showToast('Guía publicada')
        else if (!destinoPublicada && publicada) showToast('Guía despublicada')
        else showToast('Cambios guardados')
        navigate(destinoPublicada && slug ? `/guias/${slug}` : BIBLIOTECA.guias, {
          replace: true,
          state: { origen: BIBLIOTECA.guias },
        })
      } else {
        const { data, error: err } = await supabase
          .from('publications')
          .insert({
            ...payload,
            slug: '',
            author_id: user.id,
          })
          .select('slug')
          .maybeSingle()
        if (err) throw err
        showToast(destinoPublicada ? 'Guía publicada' : 'Borrador guardado')
        navigate(destinoPublicada && data?.slug ? `/guias/${data.slug}` : BIBLIOTECA.guias, {
          replace: true,
          state: { origen: BIBLIOTECA.guias },
        })
      }
    } catch (e) {
      setErrorGeneral(mensajeErrorPublicacion(e))
    } finally {
      setGuardando(null)
    }
  }

  async function confirmarEliminar() {
    if (!id) return
    setEliminando(true)
    setErrorEliminar(null)
    try {
      const { error: err } = await supabase
        .from('publications')
        .delete()
        .eq('id', id)
      if (err) throw err
      setPorEliminar(false)
      showToast('Guía eliminada')
      navigate(BIBLIOTECA.guias)
    } catch (e) {
      setErrorEliminar(mensajeErrorPublicacion(e))
    } finally {
      setEliminando(false)
    }
  }

  function botonesGuardado() {
    return (
      <>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void guardar(publicada)}
          disabled={ocupado}
        >
          <span
            className={`material-symbols-outlined${guardando === 'guardar' ? ' icon-spin' : ''}`}
            aria-hidden="true"
          >
            {guardando === 'guardar' ? 'autorenew' : 'save'}
          </span>
          {guardando === 'guardar'
            ? 'Guardando...'
            : id
              ? 'Guardar cambios'
              : 'Guardar borrador'}
        </button>
        {publicada ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void guardar(false)}
            disabled={ocupado}
          >
            <span
              className={`material-symbols-outlined${guardando === 'despublicar' ? ' icon-spin' : ''}`}
              aria-hidden="true"
            >
              {guardando === 'despublicar' ? 'autorenew' : 'visibility_off'}
            </span>
            {guardando === 'despublicar' ? 'Despublicando...' : 'Despublicar'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void guardar(true)}
            disabled={ocupado}
          >
            <span
              className={`material-symbols-outlined${guardando === 'publicar' ? ' icon-spin' : ''}`}
              aria-hidden="true"
            >
              {guardando === 'publicar' ? 'autorenew' : 'public'}
            </span>
            {guardando === 'publicar' ? 'Publicando...' : 'Publicar guía'}
          </button>
        )}
        {id && (
          <button
            type="button"
            className="btn btn-ghost guia-btn-peligro"
            onClick={() => {
              setErrorEliminar(null)
              setPorEliminar(true)
            }}
            disabled={ocupado}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              delete
            </span>
            Eliminar
          </button>
        )}
      </>
    )
  }

  return (
    <div className="social-page editor-page">
      <div className="container editor-container">
        <div className="detalle-barra">
          <Link to={BIBLIOTECA.guias} className="btn btn-ghost btn-sm">
            <IconoInterfaz nombre="arrow_back" />
            Mis guías
          </Link>
          <div className="detalle-barra-acciones">{botonesGuardado()}</div>
        </div>

        <CabeceraPagina
          titulo={id ? 'Editar guía' : 'Nueva guía'}
          descripcion="Completa los datos de la guía y arma el contenido con bloques de texto, imágenes, listas o componentes."
          icono="menu_book"
          acciones={
            id && (
              <span className={`social-pill ${publicada ? 'publica' : 'borrador'}`}>
                {publicada ? 'Publicada' : 'Borrador privado'}
              </span>
            )
          }
        />
        <IndicePagina secciones={[
          { id: 'editor-datos-titulo', etiqueta: 'Datos de la guía' },
          { id: 'editor-bloques-titulo', etiqueta: 'Contenido' },
        ]} />

        {errorGeneral && (
          <div ref={errorRef} tabIndex={-1} className="destino-seccion">
            <Aviso tipo="error" className="social-alerta" onCerrar={() => setErrorGeneral(null)}>
              {errorGeneral}
            </Aviso>
          </div>
        )}

        <section className="editor-card" aria-labelledby="editor-datos-titulo">
          <div className="editor-card-cab">
            <h2 id="editor-datos-titulo" className="destino-seccion" tabIndex={-1}>Datos de la guía</h2>
            <p>Título, resumen, tipo, categoría y portada.</p>
          </div>

          <div className="editor-card-cuerpo">
            <div className="editor-campo">
              <label className="editor-label" htmlFor="editor-titulo">
                Título
              </label>
              <input
                id="editor-titulo"
                type="text"
                className="editor-input"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej.: Cómo elegir una fuente de poder segura"
                maxLength={140}
              />
              <p className="editor-helper">
                {titulo.trim().length}/140 · Entre 5 y 140 caracteres.
              </p>
            </div>

            <div className="editor-campo">
              <label className="editor-label" htmlFor="editor-resumen">
                Resumen
              </label>
              <textarea
                id="editor-resumen"
                className="editor-textarea"
                rows={3}
                value={resumen}
                onChange={(e) => setResumen(e.target.value)}
                placeholder="Una o dos frases que expliquen de qué trata la guía."
                maxLength={360}
              />
              <p className="editor-helper">
                {resumen.trim().length}/360 · Se muestra en las tarjetas del
                listado.
              </p>
            </div>

            <div className="editor-dos-columnas">
              <div className="editor-campo">
                <label className="editor-label" htmlFor="editor-kind">
                  Tipo de publicación
                </label>
                <Selector
                  id="editor-kind"
                  className="editor-select"
                  value={kind}
                  onChange={(e) =>
                    setKind(esKind(e.target.value) ? e.target.value : 'guia')
                  }
                >
                  {KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </Selector>
              </div>
              <div className="editor-campo">
                <label className="editor-label" htmlFor="editor-categoria">
                  Categoría
                </label>
                <Selector
                  id="editor-categoria"
                  className="editor-select"
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(e.target.value)}
                >
                  {categorias.length === 0 && (
                    <option value="">Cargando categorías…</option>
                  )}
                  {categorias.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Selector>
              </div>
            </div>

            <div className="editor-campo">
              <span className="editor-label">Portada (opcional)</span>
              <div className="editor-portada">
                <div className="editor-portada-preview">
                  {portada ? (
                    <img
                      src={portada}
                      alt="Vista previa de la portada"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <span className="material-symbols-outlined" aria-hidden="true">
                      add_photo_alternate
                    </span>
                  )}
                </div>
                <div className="editor-portada-acciones">
                  <div className="editor-imagen-acciones">
                    <label className="btn btn-ghost btn-sm editor-file-btn">
                      <span
                        className={`material-symbols-outlined${subiendoPortada ? ' icon-spin' : ''}`}
                        aria-hidden="true"
                      >
                        {subiendoPortada ? 'autorenew' : 'upload'}
                      </span>
                      {subiendoPortada ? 'Subiendo...' : 'Subir portada'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        disabled={subiendoPortada}
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          e.target.value = ''
                          if (file) void subirPortada(file)
                        }}
                      />
                    </label>
                    {portada && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPortada(null)}
                        disabled={subiendoPortada}
                      >
                        Quitar portada
                      </button>
                    )}
                  </div>
                  <p className="editor-helper">
                    PNG, JPG, WebP o AVIF. Máximo 5 MB. Se guarda en el
                    almacenamiento de BuildSafe.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="editor-card" aria-labelledby="editor-bloques-titulo">
          <div className="editor-card-cab">
            <h2 id="editor-bloques-titulo" className="destino-seccion" tabIndex={-1}>
              Bloques de contenido
              <span className="publico-contador">{bloques.length}</span>
            </h2>
            <p>
              Reordena, edita o quita bloques. Los componentes se muestran con
              su ficha resumida del catálogo.
            </p>
          </div>

          <div className="editor-card-cuerpo">
            {bloques.length === 0 ? (
              <div className="editor-vacio">
                <span className="material-symbols-outlined" aria-hidden="true">
                  article
                </span>
                <p>
                  Esta guía no tiene bloques todavía. Agrega el primero desde la
                  paleta de abajo.
                </p>
              </div>
            ) : (
              <div className="editor-bloques">
                {bloques.map((bloque, i) => (
                  <BloqueEditor
                    key={i}
                    bloque={bloque}
                    index={i}
                    total={bloques.length}
                    grupos={grupos}
                    catalogoLoading={catalogoLoading}
                    catalogoError={catalogoError}
                    componentePorId={componentePorId}
                    subiendoImagen={subiendoBloque === i}
                    onCambiar={(siguiente) => actualizarBloque(i, siguiente)}
                    onMover={(dir) => moverBloque(i, dir)}
                    onEliminar={() => eliminarBloque(i)}
                    onSubirImagen={(archivo) => void subirImagenBloque(i, archivo)}
                  />
                ))}
              </div>
            )}

            <div className="editor-paleta">
              <h3>Agregar bloque</h3>
              <div className="editor-paleta-grid">
                {BLOQUES_EDITOR.map((b) => (
                  <button
                    key={b.type}
                    type="button"
                    className="editor-paleta-btn"
                    onClick={() => agregarBloque(b.type)}
                    disabled={bloques.length >= 60}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {b.icono}
                    </span>
                    <span>
                      <strong>{b.label}</strong>
                      <small>{b.descripcion}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="editor-pie">
          <p>
            {publicada
              ? 'La guía está publicada. Los cambios se aplican al guardar.'
              : 'La guía es un borrador privado hasta que la publiques.'}
          </p>
          <div className="editor-pie-acciones">{botonesGuardado()}</div>
        </div>
      </div>

      {porEliminar && (
        <ConfirmDialog
          titulo="Eliminar guía"
          descripcion={
            <>
              ¿Seguro que quieres eliminar <strong>«{titulo.trim() || 'esta guía'}»</strong>?
              También se borrarán sus comentarios. Esta acción no se puede
              deshacer.
            </>
          }
          confirmarLabel="Eliminar"
          peligro
          ocupado={eliminando}
          error={errorEliminar}
          onConfirmar={() => void confirmarEliminar()}
          onCancelar={() => setPorEliminar(false)}
        />
      )}
    </div>
  )
}
