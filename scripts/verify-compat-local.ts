// Verificación de paridad: compara el espejo local (`evaluarBuild` de
// `src/lib/compat-local.ts`) contra el RPC real `preview_build_compatibility`
// sobre selecciones aleatorias + builds del motor de recomendación.
// Ejecutar con: npx tsx scripts/verify-compat-local.ts
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import {
  CATEGORIA_SLUGS,
  evaluarBuild,
  type CategoriaSlug,
  type ComponenteCompat,
  type Seleccion,
} from '../src/lib/compat-local'
import { buildRecomendacion, type Resolucion, type UsoPrincipal } from '../src/lib/recomendacion-core'

const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((linea) => linea.includes('=') && !linea.trim().startsWith('#'))
    .map((linea) => {
      const i = linea.indexOf('=')
      return [linea.slice(0, i).trim(), linea.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
    }),
)

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)

const { data: tiposData, error: tipoErr } = await supabase
  .from('component_types')
  .select('id, slug')
const { data: compsData, error: compErr } = await supabase
  .from('components')
  .select('*')
  .eq('is_active', true)
if (tipoErr || compErr) throw tipoErr ?? compErr

const tipos = (tiposData ?? []).map((t) => ({ id: t.id, slug: t.slug }))
const pool = (compsData ?? []) as unknown as ComponenteCompat[]

const porSlug = new Map<CategoriaSlug, ComponenteCompat[]>()
for (const slug of CATEGORIA_SLUGS) porSlug.set(slug, [])
const slugPorTipo = new Map(tipos.map((t) => [t.id, t.slug]))
for (const comp of pool) {
  const slug = slugPorTipo.get(comp.type_id)
  if (slug && (CATEGORIA_SLUGS as readonly string[]).includes(slug)) {
    porSlug.get(slug as CategoriaSlug)!.push(comp)
  }
}

async function rpcMensajes(sel: Seleccion): Promise<string[]> {
  const parts = CATEGORIA_SLUGS.flatMap((slug) => {
    const comp = sel[slug]
    return comp ? [{ id: comp.id, quantity: 1 }] : []
  })
  const { data, error } = await supabase.rpc('preview_build_compatibility', { p_parts: parts })
  if (error) throw error
  return ((data ?? []) as { message: string }[]).map((r) => r.message).sort()
}

function localMensajes(sel: Seleccion): string[] {
  return evaluarBuild(sel)
    .map((v) => v.message)
    .sort()
}

let total = 0
let fallos = 0
const ejemplos: string[] = []

async function comparar(sel: Seleccion, etiqueta: string) {
  total++
  const local = localMensajes(sel)
  const rpc = await rpcMensajes(sel)
  const iguales = local.length === rpc.length && local.every((m, i) => m === rpc[i])
  if (!iguales) {
    fallos++
    if (ejemplos.length < 5) {
      const soloLocal = local.filter((m) => !rpc.includes(m))
      const soloRpc = rpc.filter((m) => !local.includes(m))
      ejemplos.push(
        `${etiqueta}\n  local: ${JSON.stringify(soloLocal)}\n  rpc:   ${JSON.stringify(soloRpc)}`,
      )
    }
  }
}

function elegirAleatorio(slug: CategoriaSlug): ComponenteCompat {
  const lista = porSlug.get(slug) ?? []
  return lista[Math.floor(Math.random() * lista.length)]
}

const ETIQUETAS: Record<CategoriaSlug, string> = {
  cpu: 'Procesador',
  motherboard: 'Placa Base',
  ram: 'Memoria RAM',
  gpu: 'Tarjeta Gráfica',
  storage: 'Almacenamiento',
  psu: 'Fuente',
  case: 'Caja',
  cooler: 'Refrigeración',
}

// 1) Un componente solo
for (let i = 0; i < 60; i++) {
  const slug = CATEGORIA_SLUGS[i % CATEGORIA_SLUGS.length]
  const sel: Seleccion = { [slug]: elegirAleatorio(slug) }
  await comparar(sel, `single:${slug}`)
}

// 2) Dos categorías
for (let i = 0; i < 90; i++) {
  const a = CATEGORIA_SLUGS[Math.floor(Math.random() * CATEGORIA_SLUGS.length)]
  const b = CATEGORIA_SLUGS[Math.floor(Math.random() * CATEGORIA_SLUGS.length)]
  const sel: Seleccion = {
    [a]: elegirAleatorio(a),
    ...(b !== a ? { [b]: elegirAleatorio(b) } : {}),
  }
  await comparar(sel, `pair:${a}+${b}`)
}

// 3) Build completa aleatoria
for (let i = 0; i < 80; i++) {
  const sel: Seleccion = {}
  for (const slug of CATEGORIA_SLUGS) sel[slug] = elegirAleatorio(slug)
  await comparar(sel, 'full-random')
}

// 4) Builds recomendadas por el motor del Modo Rápido
const usos: UsoPrincipal[] = ['gaming', 'oficina', 'edicion', 'streaming']
const resoluciones: Resolucion[] = ['1080p', '1440p', '4k']
const presupuestos = [500, 700, 900, 1200, 1500, 2000, 2500]
for (let i = 0; i < 28; i++) {
  const presupuesto = presupuestos[i % presupuestos.length]
  const uso = usos[i % usos.length]
  const resolucion = resoluciones[i % resoluciones.length]
  const res = buildRecomendacion(
    { presupuesto, uso, resolucion, detalles: { rgb: false, wifi: false, overclock: false, prioridad: 'equilibrio' } },
    pool,
    tipos,
  )
  const sel: Seleccion = {}
  for (const item of res.items) {
    if (!(CATEGORIA_SLUGS as readonly string[]).includes(item.tipoSlug)) continue
    const comp = pool.find((c) => c.id === item.componente.id)
    if (comp) sel[item.tipoSlug as CategoriaSlug] = comp
  }
  await comparar(sel, `rec:${uso}:${resolucion}:${presupuesto}`)
}

console.log(`Comparaciones: ${total} · Fallos: ${fallos}`)
if (ejemplos.length > 0) {
  console.log('\nEjemplos de divergencia:')
  for (const e of ejemplos) console.log('- ' + e)
}
console.log(
  `Categorías cubiertas: ${CATEGORIA_SLUGS.map((s) => `${ETIQUETAS[s]}(${porSlug.get(s)?.length ?? 0})`).join(' · ')}`,
)
