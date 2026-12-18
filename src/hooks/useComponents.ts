import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Tables } from '../../supabase/database.types'

type Component = Tables<'components'>
type ComponentType = Tables<'component_types'>

interface UseComponentsResult {
  types: ComponentType[]
  components: Component[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

/** Tamaño de página: PostgREST corta en 1000 filas por respuesta. */
const PAGINA = 1000

/**
 * Descarga todo el catálogo activo paginando con `range`.
 *
 * Sin paginación, PostgREST devuelve como máximo 1000 filas: con el catálogo
 * justo en ese límite, cualquier inserción nueva quedaba fuera del builder.
 */
async function fetchComponents(typeSlug?: string): Promise<Component[]> {
  let typeId: string | null = null
  if (typeSlug) {
    const { data, error } = await supabase
      .from('component_types')
      .select('id')
      .eq('slug', typeSlug)
      .single()
    if (error) throw error
    typeId = data.id
  }

  const filas: Component[] = []
  for (let desde = 0; ; desde += PAGINA) {
    let query = supabase
      .from('components')
      .select('*')
      .eq('is_active', true)
      // `id` como desempate: sin un orden total la paginación puede repetir
      // o saltar filas con el mismo nombre.
      .order('name')
      .order('id')
      .range(desde, desde + PAGINA - 1)
    if (typeId) query = query.eq('type_id', typeId)

    const { data, error } = await query
    if (error) throw error
    const pagina = data ?? []
    filas.push(...pagina)
    if (pagina.length < PAGINA) break
  }

  return filas
}

async function fetchAll(typeSlug?: string) {
  const [typesRes, components] = await Promise.all([
    supabase.from('component_types').select('*').order('name'),
    fetchComponents(typeSlug),
  ])

  if (typesRes.error) throw typesRes.error

  return {
    types: typesRes.data ?? [],
    components,
  }
}

export function useComponents(typeSlug?: string): UseComponentsResult {
  const [types, setTypes] = useState<ComponentType[]>([])
  const [components, setComponents] = useState<Component[]>([])
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const key = typeSlug ?? ''
  const loading = loadedFor !== key

  useEffect(() => {
    let stale = false

    void (async () => {
      try {
        const data = await fetchAll(typeSlug)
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
      const data = await fetchAll(typeSlug)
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
