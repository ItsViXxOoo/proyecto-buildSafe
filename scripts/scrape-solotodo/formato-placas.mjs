// Normalización de formatos de placa madre.
//
// Lo comparten el pipeline de scrapeo (`enrich-specs.mjs`, `generate-sql.mjs`)
// y la auditoría de datos (`scripts/audit-data-gaps.ts`), para que los tres
// hablen exactamente el mismo idioma que el CHECK de `components`.

// Formatos que entran en un gabinete cuyo formato máximo es `max`:
// un gabinete ATX acepta también Micro-ATX y Mini-ITX, etc. Guardar solo el
// formato mayor producía falsos "la placa no entra en el gabinete".
export const FORMATOS_POR_MAXIMO = {
  'E-ATX': ['E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX'],
  'SSI-CEB': ['SSI-CEB', 'ATX', 'Micro-ATX', 'Mini-ITX'],
  ATX: ['ATX', 'Micro-ATX', 'Mini-ITX'],
  'Micro-ATX': ['Micro-ATX', 'Mini-ITX'],
  'Mini-ITX': ['Mini-ITX'],
  'Mini-STX': ['Mini-STX'],
  DTX: ['DTX', 'Mini-ITX'],
}

// SoloTodo escribe los formatos con variantes ("Micro ATX", "mATX", "ITX");
// las columnas solo aceptan los valores del CHECK de `components`.
export function normalizarFormato(v) {
  if (v === null || v === undefined) return undefined
  const s = String(v).trim().toLowerCase().replace(/[\s_]+/g, '-')
  if (!s) return undefined
  if (s.includes('e-atx') || s === 'eatx') return 'E-ATX'
  if (s.includes('ssi-ceb')) return 'SSI-CEB'
  if (s.includes('micro') || s === 'matx' || s === 'uatx' || s === 'm-atx') return 'Micro-ATX'
  if (s.includes('mini-itx') || s === 'itx' || s === 'mitx') return 'Mini-ITX'
  if (s.includes('mini-stx') || s === 'stx') return 'Mini-STX'
  if (s.includes('dtx')) return 'DTX'
  if (s.includes('atx')) return 'ATX'
  return undefined
}

export function formatosQueEntran(max) {
  const norm = normalizarFormato(max)
  return norm ? FORMATOS_POR_MAXIMO[norm] : undefined
}
