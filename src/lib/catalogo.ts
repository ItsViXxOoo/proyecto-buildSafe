import { supabase } from './supabase'
import type { Tables } from '../../supabase/database.types'

export type Componente = Tables<'components'>
export type TipoComponente = Tables<'component_types'>

export function normalizarBusqueda(texto: string) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/** PostgREST corta en 1000 filas por respuesta. */
const PAGINA = 1000

async function fetchComponentes(typeId?: string): Promise<Componente[]> {
  const filas: Componente[] = []
  for (let desde = 0; ; desde += PAGINA) {
    let query = supabase
      .from('components')
      .select('*')
      .eq('is_active', true)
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

export interface Catalogo {
  types: TipoComponente[]
  components: Componente[]
}

/**
 * Carga el catálogo activo completo, paginado.
 * Única fuente para Builder, Comparador y Simulador (evita el corte de 1000 filas).
 */
export async function fetchCatalogo(typeSlug?: string): Promise<Catalogo> {
  let typeId: string | undefined
  if (typeSlug) {
    const { data, error } = await supabase
      .from('component_types')
      .select('id')
      .eq('slug', typeSlug)
      .single()
    if (error) throw error
    typeId = data.id
  }

  const [typesRes, components] = await Promise.all([
    supabase.from('component_types').select('*').order('name'),
    fetchComponentes(typeId),
  ])
  if (typesRes.error) throw typesRes.error

  return { types: typesRes.data ?? [], components }
}
