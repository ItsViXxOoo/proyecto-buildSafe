import { esCategoria, type CategoriaSlug } from '../lib/compat-local'

const CLAVE = 'builder_avanzado_estado_v1'

export interface EstadoAvanzadoPersistido {
  ids: Partial<Record<CategoriaSlug, string>>
  categoria: CategoriaSlug
  chips: string[]
  busqueda: string
  soloCompatibles: boolean
}

/**
 * Guarda la selección del Modo Avanzado en `sessionStorage`.
 *
 * Las fotos y specs pueden abrirse en otra pestaña o perderse por una recarga;
 * con esto la build, la categoría y los filtros sobreviven sin tocar la BD.
 */
export function leerEstadoAvanzado(): EstadoAvanzadoPersistido | null {
  try {
    const raw = sessionStorage.getItem(CLAVE)
    if (!raw) return null
    const data = JSON.parse(raw) as Record<string, unknown>
    if (!data || typeof data !== 'object') return null

    const ids: Partial<Record<CategoriaSlug, string>> = {}
    const idsRaw = data.ids
    if (idsRaw && typeof idsRaw === 'object') {
      for (const [slug, id] of Object.entries(idsRaw as Record<string, unknown>)) {
        if (esCategoria(slug) && typeof id === 'string' && id) ids[slug] = id
      }
    }

    const categoria =
      typeof data.categoria === 'string' && esCategoria(data.categoria)
        ? data.categoria
        : 'cpu'
    const chips = Array.isArray(data.chips)
      ? data.chips.filter((c): c is string => typeof c === 'string')
      : []

    return {
      ids,
      categoria,
      chips,
      busqueda: typeof data.busqueda === 'string' ? data.busqueda : '',
      soloCompatibles:
        typeof data.soloCompatibles === 'boolean' ? data.soloCompatibles : true,
    }
  } catch {
    return null
  }
}

export function guardarEstadoAvanzado(estado: EstadoAvanzadoPersistido): void {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(estado))
  } catch {
    // Sin sessionStorage (modo privado estricto): la build sigue en memoria.
  }
}

export function limpiarEstadoAvanzado(): void {
  try {
    sessionStorage.removeItem(CLAVE)
  } catch {
    // ignorar
  }
}
