import { useCallback, useEffect, useState } from 'react'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { prepararAvatar } from '../lib/avatar'
import type { RedesPerfil } from '../lib/redesPerfil'
import type { Tables } from '../../supabase/database.types'

export type Perfil = Tables<'profiles'>

export interface DatosPerfil {
  full_name: string
  username: string
  bio: string
  redes: RedesPerfil
}

interface UsePerfilResult {
  perfil: Perfil | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  updatePerfil: (datos: DatosPerfil) => Promise<Perfil>
  uploadAvatar: (archivo: File) => Promise<Perfil>
}

const perfilActualizado = new EventTarget()

function avisarActualizacion(perfil: Perfil) {
  perfilActualizado.dispatchEvent(new CustomEvent<Perfil>('cambio', { detail: perfil }))
}

export function usePerfil(): UsePerfilResult {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null

  const [data, setData] = useState<{ uid: string; perfil: Perfil } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const perfil = data && userId && data.uid === userId ? data.perfil : null
  const loading = authLoading || (userId !== null && data?.uid !== userId)

  const fetchPerfil = useCallback(async (uid: string) => {
    const { data: fila, error: err } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle()
    if (err) throw err
    if (!fila) throw new Error('No encontramos tu perfil')
    return { uid, perfil: fila }
  }, [])

  useEffect(() => {
    if (!userId) return
    const uid = userId
    let stale = false
    let huboCambio = false
    const recibir = (event: Event) => {
      const perfil = (event as CustomEvent<Perfil>).detail
      if (perfil.id !== uid) return
      huboCambio = true
      setData({ uid, perfil })
      setError(null)
    }
    perfilActualizado.addEventListener('cambio', recibir)

    void (async () => {
      try {
        const siguiente = await fetchPerfil(uid)
        if (stale || huboCambio) return
        setData(siguiente)
        setError(null)
      } catch (e) {
        if (stale || huboCambio) return
        setError(e instanceof Error ? e.message : String(e))
      }
    })()

    return () => {
      stale = true
      perfilActualizado.removeEventListener('cambio', recibir)
    }
  }, [userId, fetchPerfil])

  const refresh = useCallback(async () => {
    if (!userId) return
    setRefreshing(true)
    try {
      const siguiente = await fetchPerfil(userId)
      setData(siguiente)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRefreshing(false)
    }
  }, [userId, fetchPerfil])

  const updatePerfil = useCallback(
    async (datos: DatosPerfil) => {
      if (!userId) throw new Error('Inicia sesión para editar tu perfil.')
      const fullName = datos.full_name.trim()
      const username = datos.username.trim()
      const bio = datos.bio.trim()

      const { data: actualizado, error: err } = await supabase
        .from('profiles')
        .update({
          full_name: fullName || null,
          username,
          bio: bio || null,
          ...datos.redes,
        })
        .eq('id', userId)
        .select()
        .single()
      if (err) throw err

      setData({ uid: userId, perfil: actualizado })
      avisarActualizacion(actualizado)

      // El Header lee las iniciales desde auth; mantenemos el metadata al día.
      try {
        await supabase.auth.updateUser({ data: { full_name: fullName } })
      } catch {
        // El perfil ya quedó guardado; el metadata se sincroniza en el próximo intento.
      }

      return actualizado
    },
    [userId],
  )

  const uploadAvatar = useCallback(
    async (archivo: File) => {
      if (!userId) throw new Error('Inicia sesión para cambiar la foto.')
      const foto = await prepararAvatar(archivo)
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user.id !== userId) throw new Error('Inicia sesión para cambiar la foto.')
      const { data, error: err } = await supabase.functions.invoke<{ perfil: Perfil }>('moderar-avatar', {
        body: foto,
        headers: {
          'Content-Type': 'image/jpeg',
          Authorization: `Bearer ${session.access_token}`,
        },
      })
      if (err instanceof FunctionsHttpError) {
        const contexto = err.context as Response
        const respuesta = await contexto.json().catch(() => null) as { mensaje?: string } | null
        if (respuesta?.mensaje) throw new Error(respuesta.mensaje)
        if (contexto.status === 401 || contexto.status === 403) {
          throw new Error('Tu sesión ya no es válida. Vuelve a iniciar sesión para cambiar la foto.')
        }
        if (contexto.status === 404) {
          throw new Error('El servicio de fotos todavía no está habilitado.')
        }
      }
      if (err) {
        throw new Error('No pudimos conectarnos con el servicio de fotos. Tu foto anterior se conserva.')
      }
      if (data?.perfil?.id !== userId) {
        throw new Error('No pudimos confirmar el cambio de foto. Recarga tu perfil antes de volver a intentarlo.')
      }
      setData({ uid: userId, perfil: data.perfil })
      avisarActualizacion(data.perfil)
      return data.perfil
    },
    [userId],
  )

  return {
    perfil,
    loading: loading || refreshing,
    error,
    refresh,
    updatePerfil,
    uploadAvatar,
  }
}
