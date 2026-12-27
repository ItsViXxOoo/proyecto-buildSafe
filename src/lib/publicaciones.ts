import type { Json } from '../../supabase/database.types'
import { supabase } from './supabase'

// ── Bloques de una guía ─────────────────────────────────────────────
// Se guardan como JSONB y se renderizan como React. Nunca HTML crudo.

export type BloqueTipo =
  | 'paragraph'
  | 'heading'
  | 'list'
  | 'quote'
  | 'callout'
  | 'image'
  | 'code'
  | 'component'

export type BloquePublicacion =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'callout'; text: string }
  | { type: 'image'; url: string; alt?: string; caption?: string }
  | { type: 'code'; text: string }
  | { type: 'component'; componentId: string; note?: string }

export const BLOQUES_EDITOR: {
  type: BloqueTipo
  label: string
  icono: string
  descripcion: string
}[] = [
  { type: 'paragraph', label: 'Párrafo', icono: 'notes', descripcion: 'Texto normal' },
  { type: 'heading', label: 'Subtítulo', icono: 'title', descripcion: 'Separa secciones' },
  { type: 'list', label: 'Lista', icono: 'format_list_bulleted', descripcion: 'Puntos clave' },
  { type: 'callout', label: 'Aviso', icono: 'lightbulb', descripcion: 'Dato destacado' },
  { type: 'quote', label: 'Cita', icono: 'format_quote', descripcion: 'Frase destacada' },
  { type: 'image', label: 'Imagen', icono: 'image', descripcion: 'Desde tu equipo' },
  { type: 'code', label: 'Código', icono: 'code', descripcion: 'Comandos o configuraciones' },
  {
    type: 'component',
    label: 'Componente',
    icono: 'memory',
    descripcion: 'Incrusta una pieza del catálogo',
  },
]

export function bloqueVacio(type: BloqueTipo): BloquePublicacion {
  switch (type) {
    case 'heading':
      return { type: 'heading', text: '' }
    case 'list':
      return { type: 'list', items: [''] }
    case 'quote':
      return { type: 'quote', text: '' }
    case 'callout':
      return { type: 'callout', text: '' }
    case 'image':
      return { type: 'image', url: '', alt: '', caption: '' }
    case 'code':
      return { type: 'code', text: '' }
    case 'component':
      return { type: 'component', componentId: '', note: '' }
    default:
      return { type: 'paragraph', text: '' }
  }
}

const TIPOS_VALIDOS = new Set<string>(BLOQUES_EDITOR.map((b) => b.type))

/** Normaliza el JSONB de la base a bloques conocidos, descartando formas raras. */
export function normalizarBloques(valor: Json | null | undefined): BloquePublicacion[] {
  if (!Array.isArray(valor)) return []
  const salida: BloquePublicacion[] = []
  for (const item of valor) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const raw = item as Record<string, unknown>
    const type = raw.type
    if (typeof type !== 'string' || !TIPOS_VALIDOS.has(type)) continue

    if (type === 'list') {
      const items = Array.isArray(raw.items)
        ? raw.items.filter((v): v is string => typeof v === 'string')
        : []
      salida.push({ type: 'list', items })
    } else if (type === 'image') {
      const url = typeof raw.url === 'string' ? raw.url : ''
      if (!url) continue
      salida.push({
        type: 'image',
        url,
        alt: typeof raw.alt === 'string' ? raw.alt : '',
        caption: typeof raw.caption === 'string' ? raw.caption : '',
      })
    } else if (type === 'component') {
      const componentId = typeof raw.componentId === 'string' ? raw.componentId : ''
      if (!componentId) continue
      salida.push({
        type: 'component',
        componentId,
        note: typeof raw.note === 'string' ? raw.note : '',
      })
    } else {
      const text = typeof raw.text === 'string' ? raw.text : ''
      salida.push({ type: type as 'paragraph' | 'heading' | 'quote' | 'callout' | 'code', text })
    }
  }
  return salida
}

export function textoPlanoBloques(bloques: BloquePublicacion[]): string {
  const partes: string[] = []
  for (const b of bloques) {
    if ('text' in b) partes.push(b.text)
    else if (b.type === 'list') partes.push(...b.items)
    else if (b.type === 'image') partes.push(b.caption ?? '', b.alt ?? '')
    else if (b.type === 'component') partes.push(b.note ?? '')
  }
  return partes.join(' ').replace(/\s+/g, ' ').trim()
}

export function minutosLectura(bloques: BloquePublicacion[]): number {
  const palabras = textoPlanoBloques(bloques).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(palabras / 200))
}

export function fechaCorta(iso: string): string {
  return new Date(iso)
    .toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace('.', '')
}

export function fechaRelativaSocial(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime()
  const minutos = Math.floor(ms / 60000)
  if (minutos < 1) return 'recién'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias === 1) return 'ayer'
  if (dias < 30) return `hace ${dias} días`
  return fechaCorta(iso)
}

// ── Errores legibles de la base ─────────────────────────────────────

export function mensajeErrorPublicacion(error: unknown): string {
  const e = error as { message?: string; code?: string; details?: string } | null
  const raw = `${e?.message ?? ''} ${e?.details ?? ''}`

  if (raw.includes('publications_title_length')) return 'El título debe tener entre 5 y 140 caracteres.'
  if (raw.includes('publications_summary_length')) return 'El resumen no puede superar los 360 caracteres.'
  if (raw.includes('publications_content_size')) return 'La guía tiene demasiados bloques o es demasiado extensa.'
  if (raw.includes('publication_block_') && raw.includes('invalid_image_url')) {
    return 'Las imágenes deben usar una URL https válida.'
  }
  if (raw.includes('publication_block_') && raw.includes('invalid_component')) {
    return 'Uno de los componentes incrustados no es válido.'
  }
  if (raw.includes('publication_block_')) return 'Uno de los bloques tiene un formato inválido. Revisa su contenido.'
  if (raw.includes('23505') || raw.includes('duplicate key')) return 'Ya existe una guía con esa dirección. Cambia el título e intenta guardarla de nuevo.'
  if (raw.includes('42501') || raw.includes('row-level security')) return 'No tienes permisos para realizar esta acción.'
  if (e?.message) return e.message
  return 'Ocurrió un error inesperado.'
}

// ── Imágenes del editor (bucket publication-media) ─────────────────

const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
}
const MAX_IMAGEN = 5 * 1024 * 1024

export async function subirImagenPublicacion(
  archivo: File,
  userId: string,
  prefijo = 'guia',
): Promise<string> {
  const ext = MIME_EXT[archivo.type]
  if (!ext) throw new Error('Formato no permitido. Usa PNG, JPG, WebP o AVIF.')
  if (archivo.size > MAX_IMAGEN) throw new Error('La imagen supera los 5 MB.')

  const sufijo = Math.random().toString(36).slice(2, 8)
  const ruta = `${userId}/${prefijo}-${Date.now()}-${sufijo}.${ext}`
  const { error } = await supabase.storage
    .from('publication-media')
    .upload(ruta, archivo, { contentType: archivo.type })
  if (error) throw error

  const { data } = supabase.storage.from('publication-media').getPublicUrl(ruta)
  return data.publicUrl
}

export interface PublicacionResumen {
  id: string
  slug: string
  title: string
  summary: string
  kind: string
  cover_url: string | null
  is_published: boolean
  published_at: string | null
  created_at: string
  updated_at: string
  author_id: string | null
  category_id: string
  content: Json
}

export const ETIQUETA_KIND: Record<string, string> = {
  guia: 'Guía',
  analisis: 'Análisis',
  noticia: 'Noticia',
  blog: 'Blog',
}
