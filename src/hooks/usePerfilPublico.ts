import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { fetchSiguiendo } from '../lib/montajes'
import { fetchGuias, type GuiaFeedItem } from './usePublicaciones'
import type { Perfil } from './usePerfil'
import type { Tables } from '../../supabase/database.types'

export interface PerfilPublicoStats {
  follower_count: number
  following_count: number
  public_build_count: number
  publication_count: number
}

export interface PerfilPublicoDatos {
  perfil: Perfil
  stats: PerfilPublicoStats
  guias: GuiaFeedItem[]
}

type ViewStats = Tables<'profile_social_stats'>

async function fetchPerfilPublico(username: string): Promise<PerfilPublicoDatos | null> {
  if (username.length < 3 || username.length > 30) return null
  const { data: perfil, error } = await supabase
    .from('profiles')
    .select('*')
    .ilike('username', username.replace(/[\\%_*]/g, '\\$&'))
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!perfil) return null

  const [statsRes, guias] = await Promise.all([
    supabase
      .from('profile_social_stats')
      .select('*')
      .eq('profile_id', perfil.id)
      .maybeSingle(),
    fetchGuias({ autorId: perfil.id }),
  ])
  const stats: ViewStats | null = statsRes.data ?? null
  return {
    perfil,
    stats: {
      follower_count: stats?.follower_count ?? 0,
      following_count: stats?.following_count ?? 0,
      public_build_count: stats?.public_build_count ?? 0,
      publication_count: stats?.publication_count ?? 0,
    },
    guias,
  }
}

interface UsePerfilPublicoResult {
  datos: PerfilPublicoDatos | null
  loading: boolean
  error: string | null
  siguiendo: boolean
  refresh: () => Promise<void>
  toggleFollow: () => Promise<void>
}

export function usePerfilPublico(username: string | undefined): UsePerfilPublicoResult {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null
  const [datos, setDatos] = useState<PerfilPublicoDatos | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [siguiendo, setSiguiendo] = useState(false)

  const cargar = useCallback(async () => {
    if (!username) return
    const data = await fetchPerfilPublico(username)
    setDatos(data)
    if (data && userId && data.perfil.id !== userId) {
      const sig = await fetchSiguiendo(userId)
      setSiguiendo(sig.has(data.perfil.id))
    } else {
      setSiguiendo(false)
    }
  }, [username, userId])

  useEffect(() => {
    if (authLoading) return
    let stale = false
    setLoading(true)
    void (async () => {
      try {
        if (!username) throw new Error('Perfil no encontrado')
        const data = await fetchPerfilPublico(username)
        let sigue = false
        if (data && userId && data.perfil.id !== userId) {
          const sig = await fetchSiguiendo(userId)
          sigue = sig.has(data.perfil.id)
        }
        if (stale) return
        setDatos(data)
        setSiguiendo(sigue)
        setError(null)
      } catch (e) {
        if (stale) return
        setDatos(null)
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        if (!stale) setLoading(false)
      }
    })()
    return () => {
      stale = true
    }
  }, [authLoading, username, userId])

  const refresh = useCallback(async () => {
    try {
      await cargar()
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [cargar])

  const toggleFollow = useCallback(async () => {
    if (!userId) throw new Error('Debes iniciar sesión')
    if (!datos) return
    const autorId = datos.perfil.id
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
    setDatos((prev) =>
      prev
        ? {
            ...prev,
            stats: {
              ...prev.stats,
              follower_count: Math.max(
                0,
                prev.stats.follower_count + (siguiendo ? -1 : 1),
              ),
            },
          }
        : prev,
    )
  }, [datos, siguiendo, userId])

  return { datos, loading: authLoading || loading, error, siguiendo, refresh, toggleFollow }
}
