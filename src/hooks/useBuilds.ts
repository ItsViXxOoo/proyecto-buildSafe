import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import type { Tables, TablesInsert, TablesUpdate } from '../../supabase/database.types'

type Build = Tables<'builds'>
type BuildComponent = Tables<'build_components'>

export interface PiezaBuild {
  componentId: string
  componentTypeId: string
  priceSnapshot?: number | null
}

interface UseBuildsResult {
  builds: Build[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  createBuild: (input: { title: string; description?: string }) => Promise<Build>
  updateBuild: (
    id: string,
    input: { title?: string; description?: string | null },
  ) => Promise<Build>
  deleteBuild: (id: string) => Promise<void>
  setBuildPublic: (id: string, isPublic: boolean) => Promise<void>
  addComponent: (
    buildId: string,
    componentId: string,
    componentTypeId: string,
    priceSnapshot?: number,
  ) => Promise<void>
  removeComponent: (buildComponentId: string) => Promise<void>
  componentsOf: (buildId: string) => Promise<BuildComponent[]>
  /**
   * Deja en la build exactamente las piezas indicadas para los tipos
   * gestionados. Las piezas de otros tipos se conservan intactas.
   */
  syncComponents: (
    buildId: string,
    piezas: PiezaBuild[],
    tiposGestionados: string[],
  ) => Promise<void>
}

async function fetchBuilds(userId: string) {
  const { data, error } = await supabase
    .from('builds')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) throw error
  return { uid: userId, rows: data ?? [] }
}

export function useBuilds(): UseBuildsResult {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null

  const [data, setData] = useState<{ uid: string; rows: Build[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const builds = data && userId && data.uid === userId ? data.rows : []
  const loading = authLoading || (userId !== null && data?.uid !== userId)

  useEffect(() => {
    if (!userId) return
    const uid = userId
    let stale = false

    void (async () => {
      try {
        const next = await fetchBuilds(uid)
        if (stale) return
        setData(next)
        setError(null)
      } catch (e) {
        if (stale) return
        setData({ uid, rows: [] })
        setError(e instanceof Error ? e.message : String(e))
      }
    })()

    return () => {
      stale = true
    }
  }, [userId])

  const refresh = useCallback(async () => {
    if (!userId) return
    setRefreshing(true)
    try {
      const next = await fetchBuilds(userId)
      setData(next)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRefreshing(false)
    }
  }, [userId])

  const createBuild = useCallback(
    async (input: { title: string; description?: string }) => {
      if (!user) throw new Error('Debes iniciar sesión')
      const row: TablesInsert<'builds'> = {
        user_id: user.id,
        title: input.title,
        description: input.description ?? null,
      }
      const { data: created, error: err } = await supabase
        .from('builds')
        .insert(row)
        .select()
        .single()
      if (err) throw err
      setData((prev) =>
        prev && prev.uid === user.id
          ? { ...prev, rows: [created, ...prev.rows] }
          : { uid: user.id, rows: [created] },
      )
      return created
    },
    [user],
  )

  const updateBuild = useCallback(
    async (id: string, input: { title?: string; description?: string | null }) => {
      if (!user) throw new Error('Debes iniciar sesión')
      const patch: TablesUpdate<'builds'> = {}
      if (input.title !== undefined) patch.title = input.title
      if (input.description !== undefined) patch.description = input.description

      const { data: actualizada, error: err } = await supabase
        .from('builds')
        .update(patch)
        .eq('id', id)
        .select()
        .single()
      if (err) throw err

      setData((prev) =>
        prev && prev.uid === user.id
          ? {
              ...prev,
              rows: prev.rows
                .map((b) => (b.id === id ? actualizada : b))
                .sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
            }
          : prev,
      )
      return actualizada
    },
    [user],
  )

  const deleteBuild = useCallback(
    async (id: string) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const { error: err } = await supabase
        .from('builds')
        .delete()
        .eq('id', id)
      if (err) throw err
      setData((prev) =>
        prev && prev.uid === userId
          ? { ...prev, rows: prev.rows.filter((b) => b.id !== id) }
          : prev,
      )
    },
    [userId],
  )

  const setBuildPublic = useCallback(
    async (
      id: string,
      isPublic: boolean,
      extras?: { purpose?: string | null; coverUrl?: string | null },
    ) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const patch: TablesUpdate<'builds'> = { is_public: isPublic }
      if (extras?.purpose !== undefined) patch.purpose = extras.purpose
      if (extras?.coverUrl !== undefined) patch.cover_url = extras.coverUrl
      const { error: err } = await supabase
        .from('builds')
        .update(patch)
        .eq('id', id)
      if (err) throw err
      setData((prev) =>
        prev && prev.uid === userId
          ? {
              ...prev,
              rows: prev.rows.map((b) =>
                b.id === id
                  ? {
                      ...b,
                      is_public: isPublic,
                      ...(extras?.purpose !== undefined
                        ? { purpose: extras.purpose }
                        : {}),
                      ...(extras?.coverUrl !== undefined
                        ? { cover_url: extras.coverUrl }
                        : {}),
                    }
                  : b,
              ),
            }
          : prev,
      )
    },
    [userId],
  )

  const addComponent = useCallback(
    async (
      buildId: string,
      componentId: string,
      componentTypeId: string,
      priceSnapshot?: number,
    ) => {
      const { error: err } = await supabase.from('build_components').insert({
        build_id: buildId,
        component_id: componentId,
        component_type_id: componentTypeId,
        price_snapshot: priceSnapshot ?? null,
      })
      if (err) throw err
    },
    [],
  )

  const removeComponent = useCallback(async (buildComponentId: string) => {
    const { error: err } = await supabase
      .from('build_components')
      .delete()
      .eq('id', buildComponentId)
    if (err) throw err
  }, [])

  const componentsOf = useCallback(async (buildId: string) => {
    const { data: rows, error: err } = await supabase
      .from('build_components')
      .select('*')
      .eq('build_id', buildId)
      .order('created_at')
    if (err) throw err
    return rows ?? []
  }, [])

  const syncComponents = useCallback(
    async (buildId: string, piezas: PiezaBuild[], tiposGestionados: string[]) => {
      if (!userId) throw new Error('Debes iniciar sesión')

      const { data: actuales, error: errLectura } = await supabase
        .from('build_components')
        .select('*')
        .eq('build_id', buildId)
      if (errLectura) throw errLectura

      const gestionados = new Set(tiposGestionados)
      const porTipo = new Map<string, BuildComponent>()
      for (const fila of actuales ?? []) {
        if (gestionados.has(fila.component_type_id)) {
          porTipo.set(fila.component_type_id, fila)
        }
      }

      const deseados = new Map(piezas.map((p) => [p.componentTypeId, p]))

      const eliminar: string[] = []
      const actualizar: { id: string; pieza: PiezaBuild }[] = []
      for (const [tipo, fila] of porTipo) {
        const deseado = deseados.get(tipo)
        if (!deseado) {
          eliminar.push(fila.id)
          continue
        }
        if (
          fila.component_id !== deseado.componentId ||
          (fila.price_snapshot ?? null) !== (deseado.priceSnapshot ?? null)
        ) {
          actualizar.push({ id: fila.id, pieza: deseado })
        }
      }

      const insertar = piezas
        .filter((p) => gestionados.has(p.componentTypeId) && !porTipo.has(p.componentTypeId))
        .map((p) => ({
          build_id: buildId,
          component_id: p.componentId,
          component_type_id: p.componentTypeId,
          price_snapshot: p.priceSnapshot ?? null,
        }))

      if (eliminar.length > 0) {
        const { error: err } = await supabase
          .from('build_components')
          .delete()
          .in('id', eliminar)
        if (err) throw err
      }

      for (const { id, pieza } of actualizar) {
        const { error: err } = await supabase
          .from('build_components')
          .update({
            component_id: pieza.componentId,
            price_snapshot: pieza.priceSnapshot ?? null,
          })
          .eq('id', id)
        if (err) throw err
      }

      if (insertar.length > 0) {
        const { error: err } = await supabase
          .from('build_components')
          .insert(insertar)
        if (err) throw err
      }
    },
    [userId],
  )

  return {
    builds,
    loading: loading || refreshing,
    error,
    refresh,
    createBuild,
    updateBuild,
    deleteBuild,
    setBuildPublic,
    addComponent,
    removeComponent,
    componentsOf,
    syncComponents,
  }
}
