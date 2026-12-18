/**
 * Auditoría de `performance_tier` (CPU y GPU).
 *
 * El tier es una clase de rendimiento (1 = más básico, 5 = más potente) y lo
 * usan el recomendador y el indicador de balance CPU–GPU. Si se desalinea, las
 * dos funciones mienten. Esta auditoría comprueba:
 *
 *  1. Toda pieza activa de CPU/GPU tiene tier y está en el rango 1–5.
 *  2. La mediana de precio crece con el tier (no hay tiers invertidos).
 *  3. Coherencia estructural de CPU: el tier 1 no contiene piezas grandes, el
 *     tier 5 no contiene piezas pequeñas.
 *  4. Anclas concretas: modelos cuyo tier no puede cambiar sin revisar la escala.
 *  5. Aviso (no error): un mismo modelo de GPU aparece en tiers distintos.
 *
 * Uso:  npx tsx scripts/audit-tiers.ts
 * Sale con código 1 si hay errores; los avisos no hacen fallar la auditoría.
 */
import { readFileSync } from 'node:fs'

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

type Tipo = { id: string; slug: string }
type Fila = {
  id: string
  name: string
  type_id: string
  performance_tier: number | null
  current_price: number | string | null
  specs: Record<string, unknown> | null
}

const tipos = await rest<Tipo>('component_types?select=id,slug')
const slugPorTipo = new Map(tipos.map((t) => [t.id, t.slug]))
const filas = await rest<Fila>(
  'components?select=id,name,type_id,performance_tier,current_price,specs&is_active=eq.true',
)

type Pieza = {
  name: string
  tier: number | null
  precio: number | null
  cores: number | null
  threads: number | null
}

const numero = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

const piezasDe = (slug: string): Pieza[] =>
  filas
    .filter((f) => slugPorTipo.get(f.type_id) === slug)
    .map((f) => ({
      name: f.name,
      tier: numero(f.performance_tier),
      precio: numero(f.current_price),
      cores: numero(f.specs?.['core_count_value']),
      threads: numero(f.specs?.['thread_count_value']),
    }))

const cpus = piezasDe('cpu')
const gpus = piezasDe('gpu')

const errores: string[] = []
const avisos: string[] = []

// ── 1. Cobertura y rango ─────────────────────────────────────────
for (const [slug, lista] of [
  ['cpu', cpus],
  ['gpu', gpus],
] as const) {
  for (const p of lista) {
    if (p.tier === null) errores.push(`${slug}: "${p.name}" no tiene performance_tier.`)
    else if (p.tier < 1 || p.tier > 5)
      errores.push(`${slug}: "${p.name}" tiene tier ${p.tier} fuera de 1–5.`)
  }
}

// ── 2. Precio mediano creciente por tier ─────────────────────────
const mediana = (nums: number[]): number | null => {
  if (nums.length === 0) return null
  const orden = [...nums].sort((a, b) => a - b)
  const medio = Math.floor(orden.length / 2)
  return orden.length % 2 === 0 ? (orden[medio - 1] + orden[medio]) / 2 : orden[medio]
}

const medianaPorTier = (lista: Pieza[]): Map<number, number> => {
  const mapa = new Map<number, number>()
  for (let t = 1; t <= 5; t++) {
    const m = mediana(
      lista
        .filter((p) => p.tier === t)
        .map((p) => p.precio)
        .filter((p): p is number => p !== null),
    )
    if (m !== null) mapa.set(t, m)
  }
  return mapa
}

for (const [slug, lista] of [
  ['cpu', cpus],
  ['gpu', gpus],
] as const) {
  const medianas = medianaPorTier(lista)
  const tiers = [...medianas.keys()].sort((a, b) => a - b)
  for (let i = 1; i < tiers.length; i++) {
    const previo = medianas.get(tiers[i - 1])!
    const actual = medianas.get(tiers[i])!
    if (actual <= previo) {
      errores.push(
        `${slug}: la mediana de precio del tier ${tiers[i]} (${actual}) no supera la del tier ${tiers[i - 1]} (${previo}).`,
      )
    }
  }
}

// ── 3. Coherencia estructural de CPU ─────────────────────────────
for (const p of cpus) {
  if (p.tier === null) continue
  if (p.tier === 1) {
    if (p.cores !== null && p.cores > 4)
      errores.push(`cpu: tier 1 con ${p.cores} núcleos ("${p.name}").`)
    if (p.threads !== null && p.threads > 8)
      errores.push(`cpu: tier 1 con ${p.threads} hilos ("${p.name}").`)
  }
  if (p.tier <= 2 && p.threads !== null && p.threads > 24)
    errores.push(`cpu: tier ${p.tier} con ${p.threads} hilos ("${p.name}").`)
  if (p.tier >= 4 && p.threads !== null && p.threads < 6)
    errores.push(`cpu: tier ${p.tier} con solo ${p.threads} hilos ("${p.name}").`)
  if (p.tier === 5 && p.threads !== null && p.threads < 12)
    errores.push(`cpu: tier 5 con solo ${p.threads} hilos ("${p.name}").`)
}

// ── 4. Anclas ────────────────────────────────────────────────────
const ANCLAS: readonly { fragmento: string; tier: number }[] = [
  { fragmento: 'Celeron G6900', tier: 1 },
  { fragmento: 'i3-7100', tier: 1 },
  { fragmento: 'Ryzen 3 3200G', tier: 1 },
  { fragmento: 'Ryzen 5 5500', tier: 2 },
  { fragmento: 'Ryzen 5 5600X', tier: 3 },
  { fragmento: 'i5-14400F', tier: 3 },
  { fragmento: 'Ryzen 5 9600X', tier: 4 },
  { fragmento: 'Ultra 5 245KF', tier: 4 },
  { fragmento: 'Ryzen 9 5950X', tier: 4 },
  { fragmento: 'Ryzen 7 9800X3D', tier: 5 },
  { fragmento: 'Ryzen 7 9850X3D', tier: 5 },
  { fragmento: 'Ryzen 9 9950X3D', tier: 5 },
  { fragmento: 'i9-14900KF', tier: 5 },
  { fragmento: 'Ultra 9 285K', tier: 5 },
  { fragmento: 'Threadripper Pro 7995WX', tier: 5 },
]

for (const ancla of ANCLAS) {
  const coincidencias = cpus.filter((p) => p.name.includes(ancla.fragmento))
  if (coincidencias.length === 0) {
    avisos.push(`ancla "${ancla.fragmento}": no está en el catálogo activo.`)
    continue
  }
  for (const p of coincidencias) {
    if (p.tier !== ancla.tier) {
      errores.push(
        `ancla "${p.name}": se esperaba tier ${ancla.tier} y tiene ${p.tier ?? 'null'}.`,
      )
    }
  }
}

// ── 5. Aviso: mismo modelo de GPU en tiers distintos ─────────────
const modeloGpu = (nombre: string): string | null => {
  const rtx = nombre.match(/RTX\s+(50\d\d)(\s*Ti)?/i)
  if (rtx) return `RTX ${rtx[1]}${rtx[2] ? ' Ti' : ''}`
  const rx9 = nombre.match(/RX\s+(90\d\d)(\s*XT)?/i)
  if (rx9) return `RX ${rx9[1]}${rx9[2] ? ' XT' : ''}`
  const rx = nombre.match(/RX\s+(\d{3,4})(\s*XT)?/i)
  if (rx) return `RX ${rx[1]}${rx[2] ? ' XT' : ''}`
  const gtx = nombre.match(/RTX\s+(\d{4})(\s*Ti)?/i)
  if (gtx) return `RTX ${gtx[1]}${gtx[2] ? ' Ti' : ''}`
  return null
}

const tiersPorModelo = new Map<string, Set<number>>()
for (const p of gpus) {
  if (p.tier === null) continue
  const modelo = modeloGpu(p.name)
  if (!modelo) continue
  if (!tiersPorModelo.has(modelo)) tiersPorModelo.set(modelo, new Set())
  tiersPorModelo.get(modelo)!.add(p.tier)
}
for (const [modelo, tiers] of [...tiersPorModelo].sort((a, b) => a[0].localeCompare(b[0]))) {
  if (tiers.size > 1) {
    avisos.push(
      `gpu: ${modelo} aparece en los tiers ${[...tiers].sort((a, b) => a - b).join(', ')} (mismo modelo, distinto tier).`,
    )
  }
}

// ── Informe ──────────────────────────────────────────────────────
const distribucion = (lista: Pieza[]) =>
  [1, 2, 3, 4, 5].map((t) => `${t}:${lista.filter((p) => p.tier === t).length}`).join('  ')

console.log('\nDistribución de tiers')
console.log(`  CPU (${cpus.length}): ${distribucion(cpus)}`)
console.log(`  GPU (${gpus.length}): ${distribucion(gpus)}`)

const medianasCpu = medianaPorTier(cpus)
const medianasGpu = medianaPorTier(gpus)
console.log('\nMediana de precio por tier')
console.log(
  `  CPU: ${[1, 2, 3, 4, 5].map((t) => `${t}=${medianasCpu.get(t) ?? '—'}`).join('  ')}`,
)
console.log(
  `  GPU: ${[1, 2, 3, 4, 5].map((t) => `${t}=${medianasGpu.get(t) ?? '—'}`).join('  ')}`,
)

if (avisos.length > 0) {
  console.log(`\nAvisos (${avisos.length})`)
  for (const a of avisos) console.log(`  · ${a}`)
}

if (errores.length > 0) {
  console.log(`\nErrores (${errores.length})`)
  for (const e of errores) console.log(`  ✗ ${e}`)
  console.log('\nAuditoría de tiers: FALLÓ')
  process.exit(1)
}

console.log('\nAuditoría de tiers: OK')
