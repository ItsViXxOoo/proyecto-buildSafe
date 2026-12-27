import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import {
  fetchMisInteracciones,
  fetchMontaje,
  fetchMontajesGuardados,
  fetchMontajesPublicos,
  fetchSiguiendo,
  fetchStatsMontaje,
  type MontajeResumen,
  type StatsMontaje,
} from '../lib/montajes'

interface EstadoFeed {
  key: string
  montajes: MontajeResumen[]
  likes: Set<string>
  saves: Set<string>
  ratings: Map<string, number>
  siguiendo: Set<string>
}

function estadoVacio(key: string): EstadoFeed {
  return {
    key,
    montajes: [],
    likes: new Set(),
    saves: new Set(),
    ratings: new Map(),
    siguiendo: new Set(),
  }
}

export interface MontajesFeedResult {
  montajes: MontajeResumen[]
  loading: boolean
  error: string | null
  likes: Set<string>
  saves: Set<string>
  ratings: Map<string, number>
  siguiendo: Set<string>
  refresh: () => Promise<void>
  toggleLike: (montaje: MontajeResumen) => Promise<void>
  toggleSave: (montaje: MontajeResumen) => Promise<void>
  toggleFollow: (autorId: string) => Promise<void>
  calificar: (buildId: string, score: number) => Promise<StatsMontaje>
  quitarCalificacion: (buildId: string) => Promise<StatsMontaje>
  actualizarStats: (buildId: string, stats: StatsMontaje) => void
}

/** Feed de montajes públicos (o guardados) + estado social del usuario autenticado. */
export function useMontajesFeed(
  autorId?: string,
  opciones: { soloGuardados?: boolean; activo?: boolean } = {},
): MontajesFeedResult {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null
  const soloGuardados = Boolean(opciones.soloGuardados)
  const activo = opciones.activo ?? true
  const key = `${soloGuardados ? 'guardados' : 'publicos'}|${autorId ?? 'todos'}|${userId ?? 'anon'}`
  const [estado, setEstado] = useState<EstadoFeed | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, setRefreshing] = useState(false)

  const cargar = useCallback(async () => {
    if (!activo) return estadoVacio(key)
    const montajes = soloGuardados
      ? userId
        ? await fetchMontajesGuardados(userId)
        : []
      : await fetchMontajesPublicos(autorId)
    if (!userId) return { ...estadoVacio(key), montajes }

    const ids = montajes.map((m) => m.build.id)
    const [inter, siguiendo] = await Promise.all([
      fetchMisInteracciones(userId, ids),
      fetchSiguiendo(userId),
    ])
    return { key, montajes, ...inter, siguiendo }
  }, [activo, autorId, key, soloGuardados, userId])

  useEffect(() => {
    if (authLoading) return
    if (!activo) {
      setEstado(estadoVacio(key))
      setError(null)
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
        setEstado(estadoVacio(key))
        setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      stale = true
    }
  }, [activo, authLoading, cargar, key])

  const refresh = useCallback(async () => {
    if (authLoading || !activo) return
    setRefreshing(true)
    try {
      setEstado(await cargar())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRefreshing(false)
    }
  }, [activo, authLoading, cargar])

  const actualizarStats = useCallback((buildId: string, stats: StatsMontaje) => {
    setEstado((prev) =>
      prev
        ? {
            ...prev,
            montajes: prev.montajes.map((m) =>
              m.build.id === buildId ? { ...m, stats } : m,
            ),
          }
        : prev,
    )
  }, [])

  const toggleLike = useCallback(
    async (montaje: MontajeResumen) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const buildId = montaje.build.id
      const liked = estado?.likes.has(buildId) ?? false
      if (liked) {
        const { error: err } = await supabase
          .from('build_likes')
          .delete()
          .eq('build_id', buildId)
          .eq('user_id', userId)
        if (err) throw err
      } else {
        const { error: err } = await supabase
          .from('build_likes')
          .insert({ build_id: buildId, user_id: userId })
        if (err) throw err
      }
      setEstado((prev) => {
        if (!prev) return prev
        const likes = new Set(prev.likes)
        if (liked) likes.delete(buildId)
        else likes.add(buildId)
        return {
          ...prev,
          likes,
          montajes: prev.montajes.map((m) =>
            m.build.id === buildId
              ? {
                  ...m,
                  stats: {
                    ...m.stats,
                    like_count: Math.max(0, m.stats.like_count + (liked ? -1 : 1)),
                  },
                }
              : m,
          ),
        }
      })
    },
    [estado?.likes, userId],
  )

  const toggleSave = useCallback(
    async (montaje: MontajeResumen) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const buildId = montaje.build.id
      const saved = estado?.saves.has(buildId) ?? false
      if (saved) {
        const { error: err } = await supabase
          .from('build_saves')
          .delete()
          .eq('build_id', buildId)
          .eq('user_id', userId)
        if (err) throw err
      } else {
        const { error: err } = await supabase
          .from('build_saves')
          .insert({ build_id: buildId, user_id: userId })
        if (err) throw err
      }
      setEstado((prev) => {
        if (!prev) return prev
        const saves = new Set(prev.saves)
        if (saved) saves.delete(buildId)
        else saves.add(buildId)
        return {
          ...prev,
          saves,
          // Al quitar un guardado desde la vista de guardados, desaparece de la lista.
          montajes:
            saved && soloGuardados
              ? prev.montajes.filter((m) => m.build.id !== buildId)
              : prev.montajes,
        }
      })
    },
    [estado?.saves, soloGuardados, userId],
  )

  const toggleFollow = useCallback(
    async (autorId: string) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      if (autorId === userId) throw new Error('No puedes seguir tu propio perfil.')
      const siguiendo = estado?.siguiendo.has(autorId) ?? false
      if (siguiendo) {
        const { error: err } = await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', userId)
          .eq('following_id', autorId)
        if (err) throw err
      } else {
        const { error: err } = await supabase
          .from('user_follows')
          .insert({ follower_id: userId, following_id: autorId })
        if (err) throw err
      }
      setEstado((prev) => {
        if (!prev) return prev
        const set = new Set(prev.siguiendo)
        if (siguiendo) set.delete(autorId)
        else set.add(autorId)
        return { ...prev, siguiendo: set }
      })
    },
    [estado?.siguiendo, userId],
  )

  const calificar = useCallback(
    async (buildId: string, score: number) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const { error: err } = await supabase
        .from('build_ratings')
        .upsert(
          { build_id: buildId, user_id: userId, score },
          { onConflict: 'build_id,user_id' },
        )
      if (err) throw err
      const stats = await fetchStatsMontaje(buildId)
      setEstado((prev) => {
        if (!prev) return prev
        const ratings = new Map(prev.ratings)
        ratings.set(buildId, score)
        return {
          ...prev,
          ratings,
          montajes: prev.montajes.map((m) =>
            m.build.id === buildId ? { ...m, stats } : m,
          ),
        }
      })
      return stats
    },
    [userId],
  )

  const quitarCalificacion = useCallback(
    async (buildId: string) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const { error: err } = await supabase
        .from('build_ratings')
        .delete()
        .eq('build_id', buildId)
        .eq('user_id', userId)
      if (err) throw err
      const stats = await fetchStatsMontaje(buildId)
      setEstado((prev) => {
        if (!prev) return prev
        const ratings = new Map(prev.ratings)
        ratings.delete(buildId)
        return {
          ...prev,
          ratings,
          montajes: prev.montajes.map((m) =>
            m.build.id === buildId ? { ...m, stats } : m,
          ),
        }
      })
      return stats
    },
    [userId],
  )

  const coincide = estado?.key === key
  return {
    montajes: coincide ? estado.montajes : [],
    loading: authLoading || (activo && !coincide && !error),
    error,
    likes: coincide ? estado.likes : new Set(),
    saves: coincide ? estado.saves : new Set(),
    ratings: coincide ? estado.ratings : new Map(),
    siguiendo: coincide ? estado.siguiendo : new Set(),
    refresh,
    toggleLike,
    toggleSave,
    toggleFollow,
    calificar,
    quitarCalificacion,
    actualizarStats,
  }
}

export interface MontajeDetalleResult {
  montaje: MontajeResumen | null
  loading: boolean
  error: string | null
  liked: boolean
  saved: boolean
  siguiendo: boolean
  miRating: number | null
  refresh: () => Promise<void>
  toggleLike: () => Promise<void>
  toggleSave: () => Promise<void>
  toggleFollow: () => Promise<void>
  calificar: (score: number) => Promise<void>
  quitarCalificacion: () => Promise<void>
  actualizarStats: (stats: StatsMontaje) => void
}

/** Detalle de un montaje con interacciones sociales. */
export function useMontajeDetalle(id: string | undefined): MontajeDetalleResult {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null
  const [montaje, setMontaje] = useState<MontajeResumen | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)
  const [siguiendo, setSiguiendo] = useState(false)
  const [miRating, setMiRating] = useState<number | null>(null)

  const cargar = useCallback(async () => {
    if (!id) return
    const data = await fetchMontaje(id)
    setMontaje(data)
    if (!data || !userId) {
      setLiked(false)
      setSaved(false)
      setSiguiendo(false)
      setMiRating(null)
      return
    }
    const [inter, sig] = await Promise.all([
      fetchMisInteracciones(userId, [data.build.id]),
      fetchSiguiendo(userId),
    ])
    setLiked(inter.likes.has(data.build.id))
    setSaved(inter.saves.has(data.build.id))
    setMiRating(inter.ratings.get(data.build.id) ?? null)
    setSiguiendo(sig.has(data.build.user_id))
  }, [id, userId])

  useEffect(() => {
    if (authLoading) return
    let stale = false
    setLoading(true)
    void (async () => {
      try {
        if (stale) return
        await cargar()
        if (stale) return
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
  }, [authLoading, cargar])

  const refresh = useCallback(async () => {
    try {
      await cargar()
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [cargar])

  const actualizarStats = useCallback((stats: StatsMontaje) => {
    setMontaje((prev) => (prev ? { ...prev, stats } : prev))
  }, [])

  const toggleLike = useCallback(async () => {
    if (!montaje || !userId) throw new Error('Debes iniciar sesión')
    const buildId = montaje.build.id
    if (liked) {
      const { error: err } = await supabase
        .from('build_likes')
        .delete()
        .eq('build_id', buildId)
        .eq('user_id', userId)
      if (err) throw err
    } else {
      const { error: err } = await supabase
        .from('build_likes')
        .insert({ build_id: buildId, user_id: userId })
      if (err) throw err
    }
    setLiked(!liked)
    setMontaje((prev) =>
      prev
        ? {
            ...prev,
            stats: {
              ...prev.stats,
              like_count: Math.max(0, prev.stats.like_count + (liked ? -1 : 1)),
            },
          }
        : prev,
    )
  }, [liked, montaje, userId])

  const toggleSave = useCallback(async () => {
    if (!montaje || !userId) throw new Error('Debes iniciar sesión')
    const buildId = montaje.build.id
    if (saved) {
      const { error: err } = await supabase
        .from('build_saves')
        .delete()
        .eq('build_id', buildId)
        .eq('user_id', userId)
      if (err) throw err
    } else {
      const { error: err } = await supabase
        .from('build_saves')
        .insert({ build_id: buildId, user_id: userId })
      if (err) throw err
    }
    setSaved(!saved)
  }, [montaje, saved, userId])

  const toggleFollow = useCallback(async () => {
    if (!montaje || !userId) throw new Error('Debes iniciar sesión')
    const autorId = montaje.build.user_id
    if (autorId === userId) throw new Error('No puedes seguir tu propio perfil.')
    if (siguiendo) {
      const { error: err } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', userId)
        .eq('following_id', autorId)
      if (err) throw err
    } else {
      const { error: err } = await supabase
        .from('user_follows')
        .insert({ follower_id: userId, following_id: autorId })
      if (err) throw err
    }
    setSiguiendo(!siguiendo)
  }, [montaje, siguiendo, userId])

  const calificar = useCallback(
    async (score: number) => {
      if (!montaje || !userId) throw new Error('Debes iniciar sesión')
      const buildId = montaje.build.id
      const { error: err } = await supabase
        .from('build_ratings')
        .upsert(
          { build_id: buildId, user_id: userId, score },
          { onConflict: 'build_id,user_id' },
        )
      if (err) throw err
      setMiRating(score)
      const stats = await fetchStatsMontaje(buildId)
      setMontaje((prev) => (prev ? { ...prev, stats } : prev))
    },
    [montaje, userId],
  )

  const quitarCalificacion = useCallback(async () => {
    if (!montaje || !userId) throw new Error('Debes iniciar sesión')
    const buildId = montaje.build.id
    const { error: err } = await supabase
      .from('build_ratings')
      .delete()
      .eq('build_id', buildId)
      .eq('user_id', userId)
    if (err) throw err
    setMiRating(null)
    const stats = await fetchStatsMontaje(buildId)
    setMontaje((prev) => (prev ? { ...prev, stats } : prev))
  }, [montaje, userId])

  return {
    montaje,
    loading: authLoading || loading,
    error,
    liked,
    saved,
    siguiendo,
    miRating,
    refresh,
    toggleLike,
    toggleSave,
    toggleFollow,
    calificar,
    quitarCalificacion,
    actualizarStats,
  }
}
