import { useCallback, useEffect, useState } from 'react'
import { fetchCatalogo } from '../lib/catalogo'
import type { Componente, TipoComponente } from '../lib/catalogo'

interface UseComponentsResult {
  types: TipoComponente[]
  components: Componente[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export type { Componente, TipoComponente }

export function useComponents(typeSlug?: string): UseComponentsResult {
  const [types, setTypes] = useState<TipoComponente[]>([])
  const [components, setComponents] = useState<Componente[]>([])
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const key = typeSlug ?? ''
  const loading = loadedFor !== key

  useEffect(() => {
    let stale = false

    void (async () => {
      try {
        const data = await fetchCatalogo(typeSlug)
        if (stale) return
        setTypes(data.types)
        setComponents(data.components)
        setError(null)
        setLoadedFor(key)
      } catch (e) {
        if (stale) return
        setError(e instanceof Error ? e.message : String(e))
        setLoadedFor(key)
      }
    })()

    return () => {
      stale = true
    }
  }, [typeSlug, key])

  const refresh = useCallback(async () => {
    try {
      const data = await fetchCatalogo(typeSlug)
      setTypes(data.types)
      setComponents(data.components)
      setError(null)
      setLoadedFor(key)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [typeSlug, key])

  return { types, components, loading, error, refresh }
}
