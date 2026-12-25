import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { fotoUrl } from '../builder-avanzado/fotos'
import type { Tables } from '../../supabase/database.types'

type Build = Tables<'builds'>
type BuildComponent = Tables<'build_components'>
type Component = Tables<'components'>

export interface BuildResumen {
  build: Build
  piezas: number
  precio: number
  chips: string[]
  portada: string | null
  actualizadaHace: string
}

interface UseMisBuildsResult {
  builds: BuildResumen[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  setBuildPublic: (
    id: string,
    isPublic: boolean,
    extras?: { purpose?: string | null; coverUrl?: string | null },
  ) => Promise<void>
  deleteBuild: (id: string) => Promise<void>
}

interface DatosBuilds {
  uid: string
  rows: BuildResumen[]
}

const PRIORIDAD_PORTADA = ['case', 'gpu', 'motherboard']

export function fechaRelativa(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime()
  const minutos = Math.floor(ms / 60000)
  if (minutos < 1) return 'recién'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias === 1) return 'ayer'
  if (dias < 30) return `hace ${dias} días`
  return new Date(iso)
    .toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace('.', '')
}

async function fetchMisBuilds(uid: string): Promise<DatosBuilds> {
  const { data: filas, error: errBuilds } = await supabase
    .from('builds')
    .select('*')
    .eq('user_id', uid)
    .order('updated_at', { ascending: false })
  if (errBuilds) throw errBuilds

  const builds = filas ?? []
  if (builds.length === 0) return { uid, rows: [] }

  const { data: piezas, error: errPiezas } = await supabase
    .from('build_components')
    .select('*')
    .in('build_id', builds.map((b) => b.id))
  if (errPiezas) throw errPiezas

  const filasPiezas = piezas ?? []
  const idsComponentes = [...new Set(filasPiezas.map((p) => p.component_id))]

  const [{ data: componentes, error: errComponentes }, { data: tipos, error: errTipos }] =
    await Promise.all([
      idsComponentes.length > 0
        ? supabase
            .from('components')
            .select('id, name, brand, image_url, current_price, type_id')
            .in('id', idsComponentes)
        : Promise.resolve({ data: [] as Component[], error: null }),
      supabase.from('component_types').select('id, slug'),
    ])
  if (errComponentes) throw errComponentes
  if (errTipos) throw errTipos

  const compPorId = new Map((componentes ?? []).map((c) => [c.id, c]))
  const slugPorTipo = new Map((tipos ?? []).map((t) => [t.id, t.slug]))

  const piezasPorBuild = new Map<string, BuildComponent[]>()
  for (const pieza of filasPiezas) {
    const lista = piezasPorBuild.get(pieza.build_id)
    if (lista) lista.push(pieza)
    else piezasPorBuild.set(pieza.build_id, [pieza])
  }

  const rows = builds.map((build): BuildResumen => {
    const propias = piezasPorBuild.get(build.id) ?? []
    const conSlug = propias.map((pieza) => ({
      pieza,
      slug: slugPorTipo.get(pieza.component_type_id) ?? null,
      comp: compPorId.get(pieza.component_id) ?? null,
    }))

    const precio = conSlug.reduce((total, { pieza, comp }) => {
      const valor = pieza.price_snapshot ?? comp?.current_price ?? 0
      return total + valor * (pieza.quantity ?? 1)
    }, 0)

    const chips = conSlug
      .filter(({ slug }) => slug === 'cpu' || slug === 'gpu')
      .map(({ comp }) => comp?.name)
      .filter((nombre): nombre is string => Boolean(nombre))

    if (chips.length < 2) {
      for (const { comp } of conSlug) {
        if (chips.length >= 2) break
        if (comp && !chips.includes(comp.name)) chips.push(comp.name)
      }
    }

    let portada: string | null = null
    for (const orden of PRIORIDAD_PORTADA) {
      const encontrado = conSlug.find(
        ({ slug, comp }) => slug === orden && Boolean(comp?.image_url),
      )
      if (encontrado?.comp) {
        portada = fotoUrl(encontrado.comp.image_url, 600)
        break
      }
    }
    if (!portada) {
      const primero = conSlug.find(({ comp }) => Boolean(comp?.image_url))
      portada = fotoUrl(primero?.comp?.image_url, 600)
    }

    return {
      build,
      piezas: propias.length,
      precio,
      chips: chips.slice(0, 2),
      portada,
      actualizadaHace: fechaRelativa(build.updated_at),
    }
  })

  return { uid, rows }
}

/** Builds del usuario con el resumen que muestran las tarjetas del perfil. */
export function useMisBuilds(): UseMisBuildsResult {
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id ?? null

  const [data, setData] = useState<DatosBuilds | null>(null)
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
        const siguiente = await fetchMisBuilds(uid)
        if (stale) return
        setData(siguiente)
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
      const siguiente = await fetchMisBuilds(userId)
      setData(siguiente)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRefreshing(false)
    }
  }, [userId])

  const setBuildPublic = useCallback(
    async (
      id: string,
      isPublic: boolean,
      extras?: { purpose?: string | null; coverUrl?: string | null },
    ) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const patch: {
        is_public: boolean
        purpose?: string | null
        cover_url?: string | null
      } = { is_public: isPublic }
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
              rows: prev.rows.map((fila) =>
                fila.build.id === id
                  ? {
                      ...fila,
                      build: {
                        ...fila.build,
                        is_public: isPublic,
                        ...(extras?.purpose !== undefined
                          ? { purpose: extras.purpose }
                          : {}),
                        ...(extras?.coverUrl !== undefined
                          ? { cover_url: extras.coverUrl }
                          : {}),
                      },
                    }
                  : fila,
              ),
            }
          : prev,
      )
    },
    [userId],
  )

  const deleteBuild = useCallback(
    async (id: string) => {
      if (!userId) throw new Error('Debes iniciar sesión')
      const { error: err } = await supabase.from('builds').delete().eq('id', id)
      if (err) throw err

      setData((prev) =>
        prev && prev.uid === userId
          ? { ...prev, rows: prev.rows.filter((fila) => fila.build.id !== id) }
          : prev,
      )
    },
    [userId],
  )

  return {
    builds,
    loading: loading || refreshing,
    error,
    refresh,
    setBuildPublic,
    deleteBuild,
  }
}
