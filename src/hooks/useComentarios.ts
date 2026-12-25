import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import type { Tables } from '../../supabase/database.types'
import type { Perfil } from './usePerfil'

export type Comentario = Tables<'comments'>

export interface ComentarioHilo {
  comentario: Comentario
  autor: Perfil | null
  likes: number
  meGusta: boolean
  respuestas: ComentarioHilo[]
}

export interface ComentariosTarget {
  buildId?: string
  publicationId?: string
}

async function fetchHilos(
  target: ComentariosTarget,
  userId: string | null,
): Promise<{ hilos: ComentarioHilo[]; total: number; esModerador: boolean }> {
  let query = supabase.from('comments').select('*').order('created_at', { ascending: true })
  if (target.buildId) query = query.eq('build_id', target.buildId)
  else if (target.publicationId) query = query.eq('publication_id', target.publicationId)
  else return { hilos: [], total: 0, esModerador: false }

  const { data: filas, error } = await query
  if (error) throw error
  const comentarios = filas ?? []
  if (comentarios.length === 0) {
    return { hilos: [], total: 0, esModerador: await consultarModerador(userId) }
  }

  const autorIds = [...new Set(comentarios.map((c) => c.author_id))]
  const comentarioIds = comentarios.map((c) => c.id)
  const [autoresRes, likesRes, moderador] = await Promise.all([
    supabase.from('profiles').select('*').in('id', autorIds),
    supabase.from('comment_likes').select('comment_id, user_id').in('comment_id', comentarioIds),
    consultarModerador(userId),
  ])
  if (autoresRes.error) throw autoresRes.error
  if (likesRes.error) throw likesRes.error

  const autores = new Map((autoresRes.data ?? []).map((a) => [a.id, a]))
  const likeCount = new Map<string, number>()
  const misLikes = new Set<string>()
  for (const like of likesRes.data ?? []) {
    likeCount.set(like.comment_id, (likeCount.get(like.comment_id) ?? 0) + 1)
    if (userId && like.user_id === userId) misLikes.add(like.comment_id)
  }

  const nodos = new Map<string, ComentarioHilo>()
  for (const comentario of comentarios) {
    nodos.set(comentario.id, {
      comentario,
      autor: autores.get(comentario.author_id) ?? null,
      likes: likeCount.get(comentario.id) ?? 0,
      meGusta: misLikes.has(comentario.id),
      respuestas: [],
    })
  }

  const hilos: ComentarioHilo[] = []
  for (const comentario of comentarios) {
    const nodo = nodos.get(comentario.id)!
    if (comentario.parent_id) {
      const padre = nodos.get(comentario.parent_id)
      if (padre) padre.respuestas.push(nodo)
      else hilos.push(nodo)
    } else {
      hilos.push(nodo)
    }
  }

  return { hilos, total: comentarios.length, esModerador: moderador }
}

async function consultarModerador(userId: string | null): Promise<boolean> {
  if (!userId) return false
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()
  if (error) return false
  return data?.role === 'admin' || data?.role === 'mod'
}

interface UseComentariosResult {
  hilos: ComentarioHilo[]
  total: number
  loading: boolean
  error: string | null
  esModerador: boolean
  refresh: () => Promise<void>
  comentar: (contenido: string, parentId?: string | null) => Promise<void>
  editar: (id: string, contenido: string) => Promise<void>
  eliminar: (id: string) => Promise<void>
  alternarLike: (hilo: ComentarioHilo) => Promise<void>
}

export function useComentarios(
  target: ComentariosTarget,
  onCountChange?: (total: number) => void,
): UseComentariosResult {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null
  const buildId = target.buildId ?? ''
  const publicationId = target.publicationId ?? ''
  const [hilos, setHilos] = useState<ComentarioHilo[]>([])
  const [total, setTotal] = useState(0)
  const [esModerador, setEsModerador] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const cbRef = useRef(onCountChange)
  cbRef.current = onCountChange

  const cargar = useCallback(async () => {
    const res = await fetchHilos(
      { buildId: buildId || undefined, publicationId: publicationId || undefined },
      userId,
    )
    setHilos(res.hilos)
    setTotal(res.total)
    setEsModerador(res.esModerador)
    cbRef.current?.(res.total)
  }, [buildId, publicationId, userId])

  useEffect(() => {
    if (authLoading) return
    if (!buildId && !publicationId) {
      setHilos([])
      setTotal(0)
      setLoading(false)
      return
    }
    let stale = false
    setLoading(true)
    void (async () => {
      try {
        const res = await fetchHilos(
          { buildId: buildId || undefined, publicationId: publicationId || undefined },
          userId,
        )
        if (stale) return
        setHilos(res.hilos)
        setTotal(res.total)
        setEsModerador(res.esModerador)
        cbRef.current?.(res.total)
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
  }, [authLoading, buildId, publicationId, userId])

  const refresh = useCallback(async () => {
    try {
      await cargar()
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [cargar])

  const comentar = useCallback(
    async (contenido: string, parentId: string | null = null) => {
      if (!userId) throw new Error('Debés iniciar sesión')
      const texto = contenido.trim()
      if (!texto) throw new Error('Escribí un comentario antes de enviarlo.')
      if (texto.length > 2000) throw new Error('El comentario no puede superar los 2000 caracteres.')
      if (!buildId && !publicationId) throw new Error('Comentario sin destino')
      const { error: err } = await supabase.from('comments').insert({
        author_id: userId,
        build_id: buildId || null,
        publication_id: publicationId || null,
        parent_id: parentId,
        content: texto,
      })
      if (err) throw err
      await refresh()
    },
    [buildId, publicationId, refresh, userId],
  )

  const editar = useCallback(
    async (id: string, contenido: string) => {
      const texto = contenido.trim()
      if (!texto) throw new Error('El comentario no puede quedar vacío.')
      const { error: err } = await supabase
        .from('comments')
        .update({ content: texto })
        .eq('id', id)
      if (err) throw err
      await refresh()
    },
    [refresh],
  )

  const eliminar = useCallback(
    async (id: string) => {
      const { error: err } = await supabase.from('comments').delete().eq('id', id)
      if (err) throw err
      await refresh()
    },
    [refresh],
  )

  const alternarLike = useCallback(
    async (hilo: ComentarioHilo) => {
      if (!userId) throw new Error('Debés iniciar sesión')
      const id = hilo.comentario.id
      const { error: err } = hilo.meGusta
        ? await supabase
            .from('comment_likes')
            .delete()
            .eq('comment_id', id)
            .eq('user_id', userId)
        : await supabase.from('comment_likes').insert({ comment_id: id, user_id: userId })
      if (err) throw err
      await refresh()
    },
    [refresh, userId],
  )

  return {
    hilos,
    total,
    loading: authLoading || loading,
    error,
    esModerador,
    refresh,
    comentar,
    editar,
    eliminar,
    alternarLike,
  }
}
