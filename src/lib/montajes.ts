import { supabase } from './supabase'
import { fotoUrl } from '../builder-avanzado/fotos'
import type { Tables } from '../../supabase/database.types'
import type { Componente, TipoComponente } from './catalogo'
import type { Perfil } from '../hooks/usePerfil'

export type Build = Tables<'builds'>
export type BuildComponent = Tables<'build_components'>

export interface StatsMontaje {
  like_count: number
  comment_count: number
  rating_avg: number
  rating_count: number
}

export const STATS_VACIO: StatsMontaje = {
  like_count: 0,
  comment_count: 0,
  rating_avg: 0,
  rating_count: 0,
}

export interface PiezaMontaje {
  pieza: BuildComponent
  componente: Componente
  slug: string
}

export interface MontajeResumen {
  build: Build
  autor: Perfil | null
  piezas: PiezaMontaje[]
  precio: number
  portada: string | null
  stats: StatsMontaje
}

const ORDEN_PIEZAS = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'case',
  'psu',
  'cooler',
]

const PRIORIDAD_PORTADA = ['case', 'gpu', 'motherboard']

export function precioMontaje(piezas: PiezaMontaje[]): number {
  return piezas.reduce(
    (total, { pieza, componente }) =>
      total + (pieza.price_snapshot ?? componente.current_price ?? 0) * (pieza.quantity ?? 1),
    0,
  )
}

export function portadaMontaje(build: Build, piezas: PiezaMontaje[]): string | null {
  if (build.cover_url) return build.cover_url
  for (const tipo of PRIORIDAD_PORTADA) {
    const pieza = piezas.find(
      ({ slug, componente }) => slug === tipo && Boolean(componente.image_url),
    )
    if (pieza?.componente.image_url) return fotoUrl(pieza.componente.image_url, 800)
  }
  const primera = piezas.find(({ componente }) => Boolean(componente.image_url))
  return fotoUrl(primera?.componente.image_url, 800)
}

export function ordenarPiezas(piezas: PiezaMontaje[]): PiezaMontaje[] {
  return [...piezas].sort(
    (a, b) => ORDEN_PIEZAS.indexOf(a.slug) - ORDEN_PIEZAS.indexOf(b.slug),
  )
}

async function hidratarMontajes(
  builds: Build[],
): Promise<{ montajes: MontajeResumen[]; autores: Map<string, Perfil> }> {
  if (builds.length === 0) return { montajes: [], autores: new Map() }

  const buildIds = builds.map((b) => b.id)
  const userIds = [...new Set(builds.map((b) => b.user_id))]

  const [perfilesRes, piezasRes, statsRes, tiposRes] = await Promise.all([
    supabase.from('profiles').select('*').in('id', userIds),
    supabase.from('build_components').select('*').in('build_id', buildIds).order('created_at'),
    supabase.from('build_social_stats').select('*').in('build_id', buildIds),
    supabase.from('component_types').select('*'),
  ])

  if (perfilesRes.error) throw perfilesRes.error
  if (piezasRes.error) throw piezasRes.error
  // La vista puede no estar disponible si la migración aún no se aplicó; no bloquea el feed.
  if (tiposRes.error) throw tiposRes.error

  const piezas = piezasRes.data ?? []
  const idsComponentes = [...new Set(piezas.map((p) => p.component_id))]
  let componentes: Componente[] = []
  if (idsComponentes.length > 0) {
    const { data, error } = await supabase
      .from('components')
      .select('*')
      .in('id', idsComponentes)
    if (error) throw error
    componentes = data ?? []
  }

  const autores = new Map<string, Perfil>(
    (perfilesRes.data ?? []).map((p) => [p.id, p]),
  )
  const componentePorId = new Map(componentes.map((c) => [c.id, c]))
  const slugPorTipo = new Map<string, string>(
    ((tiposRes.data ?? []) as TipoComponente[]).map((t) => [t.id, t.slug]),
  )

  const statsPorBuild = new Map<string, StatsMontaje>()
  for (const fila of statsRes.data ?? []) {
    if (!fila.build_id) continue
    statsPorBuild.set(fila.build_id, {
      like_count: fila.like_count ?? 0,
      comment_count: fila.comment_count ?? 0,
      rating_avg: Number(fila.rating_avg ?? 0),
      rating_count: fila.rating_count ?? 0,
    })
  }

  const piezasPorBuild = new Map<string, PiezaMontaje[]>()
  for (const pieza of piezas) {
    const componente = componentePorId.get(pieza.component_id)
    if (!componente) continue
    const item: PiezaMontaje = {
      pieza,
      componente,
      slug: slugPorTipo.get(pieza.component_type_id) ?? '',
    }
    const lista = piezasPorBuild.get(pieza.build_id)
    if (lista) lista.push(item)
    else piezasPorBuild.set(pieza.build_id, [item])
  }

  const montajes = builds.map((build): MontajeResumen => {
    const suyas = ordenarPiezas(piezasPorBuild.get(build.id) ?? [])
    return {
      build,
      autor: autores.get(build.user_id) ?? null,
      piezas: suyas,
      precio: precioMontaje(suyas),
      portada: portadaMontaje(build, suyas),
      stats: statsPorBuild.get(build.id) ?? { ...STATS_VACIO },
    }
  })

  return { montajes, autores }
}

/** Feed público de montajes. La RLS solo devuelve builds públicas. */
export async function fetchMontajesPublicos(autorId?: string): Promise<MontajeResumen[]> {
  let query = supabase
    .from('builds')
    .select('*')
    .eq('is_public', true)
    .order('published_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(60)
  if (autorId) query = query.eq('user_id', autorId)
  const { data, error } = await query
  if (error) throw error
  const { montajes } = await hidratarMontajes(data ?? [])
  return montajes
}

/** Montajes públicos guardados como marcador privado por el usuario. */
export async function fetchMontajesGuardados(userId: string): Promise<MontajeResumen[]> {
  const { data: guardados, error } = await supabase
    .from('build_saves')
    .select('build_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60)
  if (error) throw error
  const ids = (guardados ?? []).map((g) => g.build_id)
  if (ids.length === 0) return []

  const { data: builds, error: errBuilds } = await supabase
    .from('builds')
    .select('*')
    .in('id', ids)
    .eq('is_public', true)
  if (errBuilds) throw errBuilds

  const porId = new Map((builds ?? []).map((b) => [b.id, b]))
  const ordenadas = ids
    .map((id) => porId.get(id))
    .filter((b): b is Build => Boolean(b))
  const { montajes } = await hidratarMontajes(ordenadas)
  return montajes
}

/** Detalle de un montaje público (o propio privado, si el dueño lo abre). */
export async function fetchMontaje(id: string): Promise<MontajeResumen | null> {
  const { data, error } = await supabase
    .from('builds')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const { montajes } = await hidratarMontajes([data])
  return montajes[0] ?? null
}

export async function fetchStatsMontaje(buildId: string): Promise<StatsMontaje> {
  const { data, error } = await supabase
    .from('build_social_stats')
    .select('*')
    .eq('build_id', buildId)
    .maybeSingle()
  if (error) throw error
  if (!data) return { ...STATS_VACIO }
  return {
    like_count: data.like_count ?? 0,
    comment_count: data.comment_count ?? 0,
    rating_avg: Number(data.rating_avg ?? 0),
    rating_count: data.rating_count ?? 0,
  }
}

export async function fetchMisInteracciones(userId: string, buildIds: string[]) {
  if (buildIds.length === 0) {
    return {
      likes: new Set<string>(),
      saves: new Set<string>(),
      ratings: new Map<string, number>(),
    }
  }
  const [likesRes, savesRes, ratingsRes] = await Promise.all([
    supabase.from('build_likes').select('build_id').eq('user_id', userId).in('build_id', buildIds),
    supabase.from('build_saves').select('build_id').eq('user_id', userId).in('build_id', buildIds),
    supabase.from('build_ratings').select('build_id, score').eq('user_id', userId).in('build_id', buildIds),
  ])
  if (likesRes.error) throw likesRes.error
  if (savesRes.error) throw savesRes.error
  if (ratingsRes.error) throw ratingsRes.error
  return {
    likes: new Set((likesRes.data ?? []).map((r) => r.build_id)),
    saves: new Set((savesRes.data ?? []).map((r) => r.build_id)),
    ratings: new Map((ratingsRes.data ?? []).map((r) => [r.build_id, r.score])),
  }
}

export async function fetchSiguiendo(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('user_follows')
    .select('following_id')
    .eq('follower_id', userId)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.following_id))
}
