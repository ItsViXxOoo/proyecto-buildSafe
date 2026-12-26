import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import type { Tables } from '../../supabase/database.types'
import type { Perfil } from './usePerfil'
import type { PublicacionResumen } from '../lib/publicaciones'
import { SLUGS_GUIAS_EQUIPO } from '../lib/guiasEquipo'

export type CategoriaPublicacion = Tables<'publication_categories'>

export interface GuiaFeedItem {
  publicacion: PublicacionResumen
  autor: Perfil | null
  categoria: CategoriaPublicacion | null
  comentarios: number
}

export async function fetchCategoriasPublicacion(): Promise<CategoriaPublicacion[]> {
  const { data, error } = await supabase
    .from('publication_categories')
    .select('*')
    .order('sort_order')
  if (error) throw error
  return data ?? []
}

interface OpcionesGuias {
  autorId?: string
  soloEquipo?: boolean
  mias?: boolean
  /** Moderación: todas las guías visibles según RLS (incluye borradores para admin/mod). */
  todas?: boolean
}

async function hidratarGuias(
  filas: PublicacionResumen[],
  categorias: CategoriaPublicacion[],
): Promise<GuiaFeedItem[]> {
  if (filas.length === 0) return []
  const autorIds = [...new Set(filas.map((f) => f.author_id).filter((id): id is string => Boolean(id)))]
  const guiaIds = filas.map((f) => f.id)

  const [autoresRes, statsRes] = await Promise.all([
    autorIds.length > 0
      ? supabase.from('profiles').select('*').in('id', autorIds)
      : Promise.resolve({ data: [] as Perfil[], error: null }),
    supabase.from('publication_social_stats').select('*').in('publication_id', guiaIds),
  ])
  if (autoresRes.error) throw autoresRes.error
  if (statsRes.error) throw statsRes.error

  const autores = new Map((autoresRes.data ?? []).map((a) => [a.id, a]))
  const categoriasPorId = new Map(categorias.map((c) => [c.id, c]))
  const comentarios = new Map(
    (statsRes.data ?? []).map((s) => [s.publication_id, s.comment_count ?? 0]),
  )

  return filas.map((publicacion) => ({
    publicacion,
    autor: publicacion.author_id ? (autores.get(publicacion.author_id) ?? null) : null,
    categoria: categoriasPorId.get(publicacion.category_id) ?? null,
    comentarios: comentarios.get(publicacion.id) ?? 0,
  }))
}

export async function fetchGuias(opciones: OpcionesGuias = {}): Promise<GuiaFeedItem[]> {
  const categorias = await fetchCategoriasPublicacion()
  let query = supabase.from('publications').select('*')

  if (opciones.mias) {
    const { data: sesion } = await supabase.auth.getUser()
    if (!sesion.user) return []
    query = query.eq('author_id', sesion.user.id).order('updated_at', { ascending: false })
  } else if (opciones.todas) {
    // La RLS solo entrega borradores a su autor o a moderadores.
    query = query.order('updated_at', { ascending: false })
  } else {
    query = query
      .eq('is_published', true)
      .order('published_at', { ascending: false })
      .order('created_at', { ascending: false })
    if (opciones.autorId) query = query.eq('author_id', opciones.autorId)
    if (opciones.soloEquipo) query = query.is('author_id', null).in('slug', SLUGS_GUIAS_EQUIPO)
  }

  const { data, error } = await query.limit(500)
  if (error) throw error
  return hidratarGuias((data ?? []) as PublicacionResumen[], categorias)
}

export async function fetchGuiaPorSlug(slug: string): Promise<GuiaFeedItem | null> {
  const [categorias, { data, error }] = await Promise.all([
    fetchCategoriasPublicacion(),
    supabase.from('publications').select('*').eq('slug', slug).maybeSingle(),
  ])
  if (error) throw error
  if (!data) return null
  const hidratadas = await hidratarGuias([data as PublicacionResumen], categorias)
  return hidratadas[0] ?? null
}

export async function fetchGuiaPorId(id: string): Promise<PublicacionResumen | null> {
  const { data, error } = await supabase
    .from('publications')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return (data as PublicacionResumen | null) ?? null
}

interface UseGuiasFeedResult {
  guias: GuiaFeedItem[]
  categorias: CategoriaPublicacion[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

/** Listado de guías: públicas, por autor, propias (incluye borradores) o todas (moderación). */
export function useGuiasFeed(opciones: OpcionesGuias = {}): UseGuiasFeedResult {
  const { user, loading: authLoading } = useAuth()
  const autorId = opciones.autorId ?? ''
  const mias = Boolean(opciones.mias)
  const todas = Boolean(opciones.todas)
  const soloEquipo = Boolean(opciones.soloEquipo)
  const key = `${mias ? 'mias' : todas ? 'todas' : soloEquipo ? 'equipo' : 'publicas'}|${autorId}|${user?.id ?? 'anon'}`
  const [estado, setEstado] = useState<{
    key: string
    guias: GuiaFeedItem[]
    categorias: CategoriaPublicacion[]
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const cargar = useCallback(async () => {
    const [guias, categorias] = await Promise.all([
      fetchGuias({ autorId: autorId || undefined, mias, todas, soloEquipo }),
      fetchCategoriasPublicacion(),
    ])
    return { key, guias, categorias }
  }, [autorId, key, mias, todas, soloEquipo])

  useEffect(() => {
    if (authLoading) return
    if (mias && !user) {
      setEstado({ key, guias: [], categorias: [] })
      return
    }
    let stale = false
    void (async () => {
      try {
        const siguiente = await cargar()
        if (stale) return
        setEstado(siguiente)
        setError(null)
      } catch (e) {
        if (stale) return
        setEstado({ key, guias: [], categorias: [] })
        setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      stale = true
    }
  }, [authLoading, cargar, key, mias, user])

  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      setEstado(await cargar())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRefreshing(false)
    }
  }, [cargar])

  return {
    guias: estado?.guias ?? [],
    categorias: estado?.categorias ?? [],
    loading: authLoading || Boolean(refreshing) || estado?.key !== key,
    error,
    refresh,
  }
}

interface UseGuiaResult {
  guia: GuiaFeedItem | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  actualizarComentarios: (count: number) => void
}

export function useGuia(slug: string | undefined): UseGuiaResult {
  const { loading: authLoading } = useAuth()
  const [guia, setGuia] = useState<GuiaFeedItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!slug) return
    const data = await fetchGuiaPorSlug(slug)
    setGuia(data)
  }, [slug])

  useEffect(() => {
    if (authLoading) return
    let stale = false
    setLoading(true)
    void (async () => {
      try {
        if (!slug) throw new Error('Falta el slug de la guía')
        const data = await fetchGuiaPorSlug(slug)
        if (stale) return
        setGuia(data)
        setError(null)
      } catch (e) {
        if (stale) return
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        if (!stale) setLoading(false)
      }
    })()
    return () => {
      stale = true
    }
  }, [authLoading, slug])

  const refresh = useCallback(async () => {
    try {
      await cargar()
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [cargar])

  const actualizarComentarios = useCallback((count: number) => {
    setGuia((prev) =>
      prev ? { ...prev, comentarios: Math.max(0, count) } : prev,
    )
  }, [])

  return {
    guia,
    loading: authLoading || loading,
    error,
    refresh,
    actualizarComentarios,
  }
}
