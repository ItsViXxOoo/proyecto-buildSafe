import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import type { Tables } from '../../supabase/database.types'

export type Perfil = Tables<'profiles'>

export interface DatosPerfil {
  full_name: string
  username: string
  bio: string
}

interface UsePerfilResult {
  perfil: Perfil | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  updatePerfil: (datos: DatosPerfil) => Promise<Perfil>
  uploadAvatar: (archivo: File) => Promise<Perfil>
}

const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

const MAX_AVATAR = 5 * 1024 * 1024

/** Ruta dentro del bucket `avatars`, o null si la URL no es del bucket. */
function rutaAvatar(url: string | null): string | null {
  if (!url) return null
  const marca = '/object/public/avatars/'
  const i = url.indexOf(marca)
  if (i === -1) return null
  return decodeURIComponent(url.slice(i + marca.length).split('?')[0])
}

/**
 * Perfil del usuario autenticado.
 *
 * Las escrituras van con el cliente autenticado: las policies de `profiles`
 * y del bucket `avatars` limitan cada fila/carpeta al propio usuario.
 */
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

    void (async () => {
      try {
        const siguiente = await fetchPerfil(uid)
        if (stale) return
        setData(siguiente)
        setError(null)
      } catch (e) {
        if (stale) return
        setError(e instanceof Error ? e.message : String(e))
      }
    })()

    return () => {
      stale = true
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
      if (!userId) throw new Error('Debes iniciar sesión')
      const fullName = datos.full_name.trim()
      const username = datos.username.trim()
      const bio = datos.bio.trim()

      const { data: actualizado, error: err } = await supabase
        .from('profiles')
        .update({
          full_name: fullName || null,
          username,
          bio: bio || null,
        })
        .eq('id', userId)
        .select()
        .single()
      if (err) throw err

      setData({ uid: userId, perfil: actualizado })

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
      if (!userId) throw new Error('Debes iniciar sesión')
      const ext = MIME_EXT[archivo.type]
      if (!ext) throw new Error('Formato no permitido. Usa PNG, JPG, WebP o AVIF.')
      if (archivo.size > MAX_AVATAR) throw new Error('La imagen supera los 5 MB.')

      const ruta = `${userId}/avatar-${Date.now()}.${ext}`
      const anterior = rutaAvatar(perfil?.avatar_url ?? null)

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(ruta, archivo, { contentType: archivo.type })
      if (uploadError) throw uploadError

      const { data: publico } = supabase.storage.from('avatars').getPublicUrl(ruta)

      const { data: actualizado, error: err } = await supabase
        .from('profiles')
        .update({ avatar_url: publico.publicUrl })
        .eq('id', userId)
        .select()
        .single()

      if (err) {
        await supabase.storage.from('avatars').remove([ruta])
        throw err
      }

      if (anterior && anterior !== ruta) {
        // La foto vieja ya no se usa; si falla, no bloquea el cambio.
        await supabase.storage.from('avatars').remove([anterior])
      }

      setData({ uid: userId, perfil: actualizado })

      try {
        await supabase.auth.updateUser({ data: { avatar_url: publico.publicUrl } })
      } catch {
        // Igual que con el nombre: el perfil es la fuente de verdad.
      }

      return actualizado
    },
    [userId, perfil?.avatar_url],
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
