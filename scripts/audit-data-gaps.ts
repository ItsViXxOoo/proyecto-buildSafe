/**
 * Auditoría de datos del catálogo (`components`).
 *
 * Responde a una pregunta concreta: ¿los avisos de "Dato no informado" del
 * motor son datos que SoloTodo realmente no tiene, o datos que el importador
 * perdió? Distingue tres casos por atributo:
 *
 *  - PERDIDO: la columna está vacía pero `specs` conserva un valor utilizable.
 *    Es un bug del pipeline y hace fallar la auditoría (exit 1).
 *  - SIN DATO: ni la columna ni el origen lo informan. El motor lo muestra como
 *    nota neutral; no es un error.
 *  - NO APLICA: el atributo no existe por diseño (p. ej. un AIO no tiene altura
 *    de torre).
 *
 * Uso:  npx tsx scripts/audit-data-gaps.ts
 */
import { readFileSync } from 'node:fs'
import { formatosQueEntran, normalizarFormato } from './scrape-solotodo/formato-placas.mjs'

const env = Object.fromEntries(
  readFileSync('.env', 'utf-8')
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.replace(/^([^=]+)=.*/, '$1'), l.replace(/^[^=]+=/, '').trim()]),
)
const URL = env['VITE_SUPABASE_URL']!
const KEY = env['VITE_SUPABASE_ANON_KEY']!

const rest = async <T>(path: string): Promise<T[]> => {
  const res = await fetch(`${URL}/rest/v1/${path}`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
  })
  if (!res.ok) throw new Error(`REST ${res.status}: ${await res.text()}`)
  return res.json()
}

type Fila = {
  id: string
  name: string
  specs: Record<string, unknown> | null
  [col: string]: unknown
}

type Atributo = { col: string; keys: string[]; etiqueta: string }

/** Atributos que el motor de compatibilidad necesita, por categoría. */
const ATRIBUTOS: Record<string, Atributo[]> = {
  gpu: [{ col: 'gpu_len_mm', keys: ['length', 'gpu_len_mm'], etiqueta: 'largo de la tarjeta' }],
  case: [
    { col: 'max_gpu_len_mm', keys: ['max_video_card_length'], etiqueta: 'largo máximo de GPU' },
    {
      col: 'max_cooler_height_mm',
      keys: ['max_cpu_cooler_height'],
      etiqueta: 'altura máxima de disipador',
    },
    {
      col: 'supported_form_factors',
      keys: ['largest_motherboard_format_format_name'],
      etiqueta: 'formatos de placa soportados',
    },
  ],
  cooler: [{ col: 'cooler_height_mm', keys: ['height'], etiqueta: 'altura del disipador' }],
  motherboard: [
    { col: 'memory_slots', keys: ['memory_slots_quantity'], etiqueta: 'ranuras de memoria' },
    { col: 'ram_type', keys: ['memory_slots_mtype_itype_type_name'], etiqueta: 'tipo de memoria' },
    { col: 'socket', keys: ['socket_socket_unicode'], etiqueta: 'socket' },
    { col: 'form_factor', keys: ['format_unicode'], etiqueta: 'factor de forma' },
  ],
  cpu: [
    { col: 'socket', keys: ['socket_unicode'], etiqueta: 'socket' },
    { col: 'tdp_w', keys: ['tdp'], etiqueta: 'consumo (TDP)' },
  ],
  ram: [
    { col: 'capacity_gb', keys: ['capacity_total_capacity_value'], etiqueta: 'capacidad' },
    { col: 'speed_mts', keys: ['bus_frequency_value'], etiqueta: 'velocidad' },
    { col: 'ram_type', keys: ['bus_bus_bus_type_name'], etiqueta: 'tipo de memoria' },
  ],
  psu: [{ col: 'psu_watts', keys: ['power_value'], etiqueta: 'potencia' }],
  storage: [{ col: 'capacity_gb', keys: ['capacity_value'], etiqueta: 'capacidad' }],
}

const tipos = await rest<{ id: string; slug: string }>('component_types?select=id,slug')
const pool = await rest<Fila>('components?select=id,name,brand,type_id,specs,*&is_active=eq.true')
const slugDe = new Map(tipos.map((t) => [t.id, t.slug]))

const vacio = (v: unknown) =>
  v === null || v === undefined || (Array.isArray(v) && v.length === 0)

const esAio = (specs: Record<string, unknown>) =>
  /l[ií]quida/i.test(String(specs.type_name ?? ''))

/** Valor positivo del origen, o `undefined`. SoloTodo usa 0 para "no informado". */
function utilizable(atributo: Atributo, specs: Record<string, unknown>) {
  if (atributo.col === 'supported_form_factors') {
    const formatos = formatosQueEntran(specs.largest_motherboard_format_format_name)
    return formatos ? formatos.join(', ') : undefined
  }
  for (const key of atributo.keys) {
    const n = Number(specs[key])
    if (Number.isFinite(n) && n > 0) return String(n)
  }
  return undefined
}

const perdidos: string[] = []
const sinDato = new Map<string, number>()
const noAplica = new Map<string, number>()
const sentinelas = new Map<string, number>()

for (const fila of pool) {
  const slug = slugDe.get(fila.type_id) ?? '?'
  const specs = fila.specs ?? {}
  for (const atributo of ATRIBUTOS[slug] ?? []) {
    if (!vacio(fila[atributo.col])) continue

    const origen = utilizable(atributo, specs)
    if (origen !== undefined) {
      perdidos.push(
        `${slug}.${atributo.col} · ${fila.name} → el origen informa ${origen}`,
      )
      continue
    }

    if (slug === 'cooler' && atributo.col === 'cooler_height_mm' && esAio(specs)) {
      const k = 'cooler: AIO sin altura de torre (por diseño)'
      noAplica.set(k, (noAplica.get(k) ?? 0) + 1)
      continue
    }

    const k = `${slug}.${atributo.col} · ${atributo.etiqueta}`
    sinDato.set(k, (sinDato.get(k) ?? 0) + 1)

    const cero = atributo.keys.filter((key) => specs[key] === 0 || specs[key] === '0')
    if (cero.length > 0) {
      const kc = `${slug}.${atributo.col} · venía como 0 en el origen`
      sentinelas.set(kc, (sentinelas.get(kc) ?? 0) + 1)
    }
  }
}

// Coherencia de la propia base: un gabinete debe aceptar su formato mayor.
for (const fila of pool) {
  if (slugDe.get(fila.type_id) !== 'case') continue
  const specs = fila.specs ?? {}
  const maximo = normalizarFormato(specs.largest_motherboard_format_format_name)
  if (!maximo) continue
  const propios = (fila.supported_form_factors as string[] | null) ?? []
  if (!propios.includes(maximo)) {
    perdidos.push(`case.supported_form_factors · ${fila.name} → no incluye su formato ${maximo}`)
  }
}

const orden = (m: Map<string, number>) =>
  [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))

console.log(`\n== Auditoría de datos del catálogo ==`)
console.log(`Componentes activos: ${pool.length}`)

if (perdidos.length === 0) {
  console.log('\n✅ 0 datos perdidos: todo lo que el origen informa está importado.')
} else {
  console.log(`\n❌ Datos perdidos en el importador: ${perdidos.length}`)
  for (const linea of perdidos.slice(0, 40)) console.log(`   · ${linea}`)
  if (perdidos.length > 40) console.log(`   … y ${perdidos.length - 40} más`)
}

if (sinDato.size > 0) {
  console.log('\nSin dato en el origen (la UI lo muestra como "Dato no informado"):')
  for (const [k, n] of orden(sinDato)) console.log(`   ${String(n).padStart(4)}  ${k}`)
}

if (noAplica.size > 0) {
  console.log('\nNo aplica por diseño:')
  for (const [k, n] of orden(noAplica)) console.log(`   ${String(n).padStart(4)}  ${k}`)
}

if (sentinelas.size > 0) {
  console.log('\nSentinelas descartadas (0 = no informado → NULL):')
  for (const [k, n] of orden(sentinelas)) console.log(`   ${String(n).padStart(4)}  ${k}`)
}

process.exit(perdidos.length === 0 ? 0 : 1)
