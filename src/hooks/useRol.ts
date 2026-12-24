import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'

/** Rol del usuario autenticado en `profiles` (para moderación de guías y comentarios). */
export function useRol(): { rol: string | null; esModerador: boolean; loading: boolean } {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null
  const [estado, setEstado] = useState<{ uid: string; rol: string | null } | null>(null)

  useEffect(() => {
    if (authLoading) return
    if (!userId) return
    let stale = false
    void (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle()
      if (stale) return
      setEstado({ uid: userId, rol: data?.role ?? null })
    })()
    return () => {
      stale = true
    }
  }, [authLoading, userId])

  const coincide = userId != null && estado?.uid === userId
  const rol = coincide ? (estado?.rol ?? null) : null
  return {
    rol,
    esModerador: rol === 'admin' || rol === 'mod',
    loading: authLoading || (userId != null && !coincide),
  }
}
