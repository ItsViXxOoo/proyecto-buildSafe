// Espejo en TypeScript del motor de compatibilidad v2 (ver migración 00011).
//
// Propósito: el Modo Avanzado necesita evaluar CADA FILA del catálogo contra la
// selección actual sin disparar una query por componente. El resultado global se
// sigue validando contra el RPC real (`preview_build_compatibility`) para que la
// fuente de verdad sea la base de datos.
//
// Las 8 reglas, severidades y mensajes se copian literalmente de la tabla
// `compatibility_rules`. Si se agrega/edita una regla en la BD, hay que espejarla
// aquí (y viceversa).
import type { ComponenteCore } from './recomendacion-core'

export type CategoriaSlug =
  | 'cpu'
  | 'motherboard'
  | 'ram'
  | 'gpu'
  | 'storage'
  | 'psu'
  | 'case'
  | 'cooler'

export type Severidad = 'error' | 'warning'

/** Fila de `components` con los atributos planos que usa el motor. */
export type ComponenteCompat = ComponenteCore & {
  memory_slots?: number | null
  cooler_sockets?: string[] | null
}

export type Seleccion = Partial<Record<CategoriaSlug, ComponenteCompat>>

export interface Violacion {
  ruleId: string | null
  severity: Severidad
  message: string
  /** Categorías participantes; sirve para atribuir el resultado a una fila. */
  tipos: CategoriaSlug[]
  /** Categoría cuyo dato está incompleto (solo avisos de datos). */
  origen?: CategoriaSlug
  /**
   * `'dato'` marca los avisos por información faltante del catálogo. No son
   * advertencias de compatibilidad: se muestran como nota neutral y nunca
   * cuentan en el badge del montaje.
   */
  clase?: 'dato'
}

interface Categoria {
  slug: CategoriaSlug
  label: string
  labelCorto: string
  icono: string
  descripcion: string
}

export const CATEGORIAS: readonly Categoria[] = [
  {
    slug: 'cpu',
    label: 'Procesador (CPU)',
    labelCorto: 'Procesador',
    icono: 'memory',
    descripcion: 'El cerebro del equipo. Define el socket de la placa y el consumo base.',
  },
  {
    slug: 'motherboard',
    label: 'Placa Base',
    labelCorto: 'Placa Base',
    icono: 'developer_board',
    descripcion: 'Conecta todo. Debe coincidir en socket, tipo de RAM y formato con la caja.',
  },
  {
    slug: 'ram',
    label: 'Memoria RAM',
    labelCorto: 'Memoria RAM',
    icono: 'memory_alt',
    descripcion: 'Capacidad y velocidad para tu uso. El tipo debe coincidir con la placa.',
  },
  {
    slug: 'gpu',
    label: 'Tarjeta Gráfica (GPU)',
    labelCorto: 'Tarjeta Gráfica',
    icono: 'video_camera_back',
    descripcion: 'Rendimiento en juegos y edición. Revisa el largo y el consumo.',
  },
  {
    slug: 'storage',
    label: 'Almacenamiento',
    labelCorto: 'Almacenamiento',
    icono: 'hard_drive',
    descripcion: 'NVMe es lo más rápido; SSD SATA es equilibrado; HDD, capacidad barata.',
  },
  {
    slug: 'case',
    label: 'Caja (Torre)',
    labelCorto: 'Caja',
    icono: 'desktop_windows',
    descripcion: 'Debe soportar el formato de la placa y el largo de la GPU.',
  },
  {
    slug: 'psu',
    label: 'Fuente de Alimentación',
    labelCorto: 'Fuente',
    icono: 'power',
    descripcion: 'Potencia suficiente (TDP + 30%) y una certificación real.',
  },
  {
    slug: 'cooler',
    label: 'Refrigeración',
    labelCorto: 'Refrigeración',
    icono: 'ac_unit',
    descripcion: 'Debe soportar el socket de la CPU y caber en la caja.',
  },
]

export const CATEGORIA_SLUGS: readonly CategoriaSlug[] = CATEGORIAS.map((c) => c.slug)

export function esCategoria(valor: string): valor is CategoriaSlug {
  return (CATEGORIA_SLUGS as readonly string[]).includes(valor)
}

export function metaCategoria(slug: CategoriaSlug): Categoria {
  return CATEGORIAS.find((c) => c.slug === slug) ?? CATEGORIAS[0]
}

/** Componentes sin los cuales el motor no puede validar nada. */
export const ESENCIALES: readonly CategoriaSlug[] = ['cpu', 'motherboard', 'ram', 'psu']

/** Margen de seguridad de la fuente, alineado con el motor SQL. */
const MARGEN_PSU = 1.3

interface Regla {
  id: string
  tipoA: CategoriaSlug
  attrA: string
  op: 'eq' | 'lte' | 'in_array' | 'sum_lte'
  tipoB?: CategoriaSlug
  attrB?: string
  severity: Severidad
  message: string
}

// Copia literal de `public.compatibility_rules` (8 reglas activas).
const REGLAS: readonly Regla[] = [
  {
    id: 'e55b904f-f96b-4723-b665-40e9b5c89d93',
    tipoA: 'cpu',
    attrA: 'socket',
    op: 'eq',
    tipoB: 'motherboard',
    attrB: 'socket',
    severity: 'error',
    message: 'El socket del procesador no coincide con el de la placa madre.',
  },
  {
    id: '942fface-d58a-4c1c-9693-b0095b826189',
    tipoA: 'ram',
    attrA: 'ram_type',
    op: 'eq',
    tipoB: 'motherboard',
    attrB: 'ram_type',
    severity: 'error',
    message: 'El tipo de memoria RAM no es compatible con la placa madre.',
  },
  {
    id: '12041f36-fd59-464b-8d09-8145bde94dd6',
    tipoA: 'motherboard',
    attrA: 'form_factor',
    op: 'in_array',
    tipoB: 'case',
    attrB: 'supported_form_factors',
    severity: 'error',
    message: 'El factor de forma de la placa madre no entra en el gabinete.',
  },
  {
    id: '37702cfa-40e0-430b-8550-90ab5ef5a6a2',
    tipoA: 'gpu',
    attrA: 'gpu_len_mm',
    op: 'lte',
    tipoB: 'case',
    attrB: 'max_gpu_len_mm',
    severity: 'error',
    message: 'La tarjeta de video es más larga que el espacio máximo del gabinete.',
  },
  {
    id: 'f3a3636a-cc8f-42ec-a7cf-bfbc987527e7',
    tipoA: 'cooler',
    attrA: 'cooler_height_mm',
    op: 'lte',
    tipoB: 'case',
    attrB: 'max_cooler_height_mm',
    severity: 'warning',
    message: 'El disipador puede no caber por altura en el gabinete.',
  },
  {
    id: 'c6aae78e-fc6d-475d-ba89-e7b6aca6e84e',
    tipoA: 'psu',
    attrA: 'total_tdp_overhead',
    op: 'lte',
    tipoB: 'psu',
    attrB: 'psu_watts',
    severity: 'warning',
    message: 'La fuente de poder puede no cubrir el consumo estimado de la build (TDP + 30%).',
  },
  {
    id: '74f64b0d-562f-45c9-9181-89022dcd9959',
    tipoA: 'ram',
    attrA: 'ram_modules',
    op: 'sum_lte',
    tipoB: 'motherboard',
    attrB: 'memory_slots',
    severity: 'warning',
    message: 'La cantidad de módulos de RAM excede los puertos disponibles de la placa madre.',
  },
  {
    id: '60de7b72-1dd0-435c-b441-b775094c1907',
    tipoA: 'cpu',
    attrA: 'socket',
    op: 'in_array',
    tipoB: 'cooler',
    attrB: 'cooler_sockets',
    severity: 'warning',
    message: 'El disipador no declara compatibilidad con el socket del procesador.',
  },
]

const REGLA_PSU = REGLAS.find((r) => r.attrA === 'total_tdp_overhead')!

/** Contraparte mínima que hace falta para dar un veredicto en una fila. */
const CONTRAPARTE: Partial<Record<CategoriaSlug, CategoriaSlug>> = {
  cpu: 'motherboard',
  motherboard: 'cpu',
  ram: 'motherboard',
  gpu: 'case',
  case: 'motherboard',
  cooler: 'cpu',
}

function attrDe(c: ComponenteCompat, attr: string): unknown {
  return (c as unknown as Record<string, unknown>)[attr]
}

/** Mismo criterio numérico que el motor SQL: solo números no negativos. */
function numero(valor: unknown): number | null {
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  if (typeof valor === 'string' && /^[0-9]+(\.[0-9]+)?$/.test(valor)) return Number(valor)
  return null
}

const esNulo = (v: unknown) => v === null || v === undefined

/**
 * Etiquetas legibles de los atributos que puede faltar en el catálogo.
 * El motor (local y SQL) sigue usando nombres de columna; esto es solo para
 * que la interfaz hable en español y no muestre `gpu_len_mm`.
 */
const ETIQUETAS_ATRIBUTO: Record<string, string> = {
  gpu_len_mm: 'la longitud de la tarjeta gráfica',
  max_gpu_len_mm: 'la longitud máxima de tarjeta gráfica del gabinete',
  cooler_height_mm: 'la altura del disipador',
  max_cooler_height_mm: 'la altura máxima de disipador del gabinete',
  memory_slots: 'el número de ranuras de memoria',
  ram_modules: 'la cantidad de módulos de memoria',
  psu_watts: 'la potencia de la fuente',
  socket: 'el socket',
  ram_type: 'el tipo de memoria',
  form_factor: 'el factor de forma',
  supported_form_factors: 'los formatos de placa soportados',
  cooler_sockets: 'los sockets de refrigeración soportados',
  tdp_w: 'el consumo (TDP)',
}

/** Cómo se nombra una categoría esencial cuando falta por completo. */
const FALTA_ESENCIAL: Record<string, string> = {
  cpu: 'el procesador',
  motherboard: 'la placa base',
  ram: 'la memoria RAM',
  psu: 'la fuente de poder',
}

export function etiquetaAtributo(attr: string): string {
  return ETIQUETAS_ATRIBUTO[attr] ?? attr
}

/** `true` si la violación es solo información faltante del catálogo. */
export const esAvisoDeDatos = (v: Violacion): boolean => v.clase === 'dato'

/**
 * Reescribe los mensajes canónicos del motor (idénticos a los del RPC) en
 * español legible. Acepta también las filas que llegan del RPC, donde solo
 * tenemos el texto.
 */
export function mensajeLegible(message: string): string {
  const incompleto = /^Datos incompletos en (.+): falta ([a-z_]+)\.$/i.exec(message)
  if (incompleto) {
    return `${incompleto[1]}: no tenemos ${etiquetaAtributo(incompleto[2])}.`
  }
  const noNumerico = /^No se pudo evaluar ([a-z_]+) vs ([a-z_]+) \(valores no numéricos\)\.$/i.exec(
    message,
  )
  if (noNumerico) {
    return `No pudimos comparar ${etiquetaAtributo(noNumerico[1])} con ${etiquetaAtributo(
      noNumerico[2],
    )}.`
  }
  // Variante del RPC para reglas de suma (`sum_lte`).
  const noNumericoSimple = /^No se pudo evaluar ([a-z_]+) \(valor no numérico\)\.$/i.exec(message)
  if (noNumericoSimple) {
    return `No pudimos interpretar ${etiquetaAtributo(noNumericoSimple[1])}.`
  }
  const esencial = /^Falta un componente esencial: ([a-z]+)\.$/i.exec(message)
  if (esencial && esCategoria(esencial[1])) {
    return `Falta elegir ${FALTA_ESENCIAL[esencial[1]] ?? metaCategoria(esencial[1]).labelCorto}.`
  }
  return message
}

/** Igual que `esAvisoDeDatos`, pero a partir del texto (filas del RPC). */
export function esAvisoDeDatosTexto(message: string): boolean {
  return (
    /^Datos incompletos en /i.test(message) || /^No se pudo evaluar /i.test(message)
  )
}

function incompleto(
  c: ComponenteCompat,
  attr: string,
  regla: Regla,
  origen: CategoriaSlug,
): Violacion {
  return {
    ruleId: regla.id,
    severity: 'warning',
    message: `Datos incompletos en ${c.name}: falta ${attr}.`,
    tipos: [origen],
    origen,
    clase: 'dato',
  }
}

function violacion(regla: Regla, tipos: CategoriaSlug[]): Violacion {
  return {
    ruleId: regla.id,
    severity: regla.severity,
    message: regla.message,
    tipos,
  }
}

function noNumerico(regla: Regla, tipos: CategoriaSlug[]): Violacion {
  return {
    ruleId: regla.id,
    severity: 'warning',
    message: `No se pudo evaluar ${regla.attrA} vs ${regla.attrB ?? regla.attrA} (valores no numéricos).`,
    tipos,
    clase: 'dato',
  }
}

/**
 * Refrigeración líquida (AIO): no tiene altura de torre, así que la regla de
 * altura del gabinete no aplica y no debe generar avisos por dato faltante.
 */
export function esRefrigeracionLiquida(c: ComponenteCompat | undefined): boolean {
  if (!c) return false
  const specs = (c.specs ?? {}) as Record<string, unknown>
  return /l[ií]quida/i.test(String(specs.type_name ?? ''))
}

/** Suma de TDP de todos los componentes salvo la fuente (igual que el RPC). */
export function sumaTdp(sel: Seleccion): number {
  let total = 0
  for (const slug of CATEGORIA_SLUGS) {
    if (slug === 'psu') continue
    total += sel[slug]?.tdp_w ?? 0
  }
  return total
}

/** Watts recomendados para la fuente: consumo × 1.3 (redondeado hacia arriba). */
export function wattsRecomendados(sel: Seleccion): number {
  return Math.ceil(sumaTdp(sel) * MARGEN_PSU)
}

/**
 * Evalúa todas las reglas del motor sobre una selección.
 * Réplica de `_run_compatibility_checks`: incluye el error por componentes
 * esenciales faltantes y los avisos por atributos nulos.
 */
export function evaluarBuild(sel: Seleccion): Violacion[] {
  const out: Violacion[] = []

  for (const esencial of ESENCIALES) {
    if (!sel[esencial]) {
      out.push({
        ruleId: null,
        severity: 'error',
        message: `Falta un componente esencial: ${esencial}.`,
        tipos: [esencial],
      })
    }
  }

  for (const regla of REGLAS) {
    if (regla.attrA === 'total_tdp_overhead') {
      const psu = sel.psu
      if (!psu) continue
      const watts = numero(psu.psu_watts)
      if (watts === null) {
        out.push(incompleto(psu, 'psu_watts', regla, 'psu'))
        continue
      }
      if (Math.ceil(sumaTdp(sel) * MARGEN_PSU) > watts) out.push(violacion(regla, ['psu']))
      continue
    }

    // Un AIO no tiene altura de torre: la regla de altura no le aplica ni debe
    // avisar de un dato que no existe por diseño.
    if (regla.attrA === 'cooler_height_mm' && esRefrigeracionLiquida(sel.cooler)) continue

    const a = sel[regla.tipoA]
    if (!a) continue
    const izquierda = attrDe(a, regla.attrA)
    if (esNulo(izquierda)) {
      out.push(incompleto(a, regla.attrA, regla, regla.tipoA))
      continue
    }

    if (regla.op === 'sum_lte') {
      const tipoB = regla.tipoB!
      const b = sel[tipoB]
      if (!b) continue
      const nIzq = numero(izquierda)
      if (nIzq === null) {
        out.push(noNumerico(regla, [regla.tipoA, tipoB]))
        continue
      }
      const derecha = attrDe(b, regla.attrB!)
      if (esNulo(derecha)) {
        out.push(incompleto(b, regla.attrB!, regla, tipoB))
        continue
      }
      const nDer = numero(derecha)
      if (nDer === null) {
        out.push(noNumerico(regla, [regla.tipoA, tipoB]))
        continue
      }
      if (nIzq > nDer) out.push(violacion(regla, [regla.tipoA, tipoB]))
      continue
    }

    if (regla.tipoB) {
      const b = sel[regla.tipoB]
      if (!b) continue
      const derecha = attrDe(b, regla.attrB!)
      if (Array.isArray(derecha)) {
        if (regla.op === 'in_array' && !derecha.map(String).includes(String(izquierda))) {
          out.push(violacion(regla, [regla.tipoA, regla.tipoB]))
        }
        continue
      }
      if (esNulo(derecha)) {
        out.push(incompleto(b, regla.attrB!, regla, regla.tipoB))
        continue
      }
      if (regla.op === 'eq') {
        if (String(izquierda) !== String(derecha)) {
          out.push(violacion(regla, [regla.tipoA, regla.tipoB]))
        }
      } else if (regla.op === 'lte') {
        const nIzq = numero(izquierda)
        const nDer = numero(derecha)
        if (nIzq === null || nDer === null) {
          out.push(noNumerico(regla, [regla.tipoA, regla.tipoB]))
        } else if (nIzq > nDer) {
          out.push(violacion(regla, [regla.tipoA, regla.tipoB]))
        }
      }
    }
  }

  return out
}

/**
 * Evalúa un candidato de una categoría contra el resto de la selección.
 * Solo devuelve lo que afecta a esa fila: los avisos de datos incompletos de
 * OTROS componentes se omiten (ya se muestran en su propia fila).
 */
export function evaluarCandidato(
  slug: CategoriaSlug,
  candidato: ComponenteCompat,
  sel: Seleccion,
): Violacion[] {
  const sel2: Seleccion = { ...sel, [slug]: candidato }
  const out = evaluarBuild(sel2).filter(
    (v) => v.tipos.includes(slug) && (v.origen === undefined || v.origen === slug),
  )

  // La potencia agregada también depende de la CPU/GPU elegida: si la fuente
  // ya seleccionada no alcanza, la fila debe avisarlo (no solo la de PSU).
  if (
    (slug === 'cpu' || slug === 'gpu') &&
    sel2.psu &&
    !out.some((v) => v.ruleId === REGLA_PSU.id)
  ) {
    const watts = numero(sel2.psu.psu_watts)
    if (watts !== null && Math.ceil(sumaTdp(sel2) * MARGEN_PSU) > watts) {
      out.push({
        ruleId: REGLA_PSU.id,
        severity: 'warning',
        message: REGLA_PSU.message,
        tipos: [slug, 'psu'],
      })
    }
  }

  return out
}

export type EstadoTipo =
  | 'incompatible'
  | 'advertencia'
  | 'sin-datos'
  | 'compatible'
  | 'seleccionado'
  | 'pendiente'

export interface EstadoFila {
  tipo: EstadoTipo
  etiqueta: string
  detalle?: string
}

/** Estado visual de una fila del catálogo. */
export function estadoCandidato(
  slug: CategoriaSlug,
  candidato: ComponenteCompat,
  sel: Seleccion,
): EstadoFila {
  const violaciones = evaluarCandidato(slug, candidato, sel)
  const errores = violaciones.filter((v) => v.severity === 'error')
  if (errores.length > 0) {
    return {
      tipo: 'incompatible',
      etiqueta: 'Incompatible',
      detalle: mensajeLegible(errores[0].message),
    }
  }
  // Lo ya elegido manda: una pieza seleccionada no debe verse "con problemas"
  // por un dato que el catálogo no informa.
  if (sel[slug]?.id === candidato.id) {
    return { tipo: 'seleccionado', etiqueta: 'Seleccionado' }
  }
  const avisos = violaciones.filter((v) => v.severity === 'warning' && !esAvisoDeDatos(v))
  if (avisos.length > 0) {
    return {
      tipo: 'advertencia',
      etiqueta: 'Advertencia',
      detalle: mensajeLegible(avisos[0].message),
    }
  }
  const datos = violaciones.filter(esAvisoDeDatos)
  if (datos.length > 0) {
    return {
      tipo: 'sin-datos',
      etiqueta: 'Dato no informado',
      detalle: mensajeLegible(datos[0].message),
    }
  }
  const contraparte = CONTRAPARTE[slug]
  if (contraparte && !sel[contraparte]) {
    return {
      tipo: 'pendiente',
      etiqueta: `Falta ${metaCategoria(contraparte).labelCorto}`,
      detalle: `Añade ${metaCategoria(contraparte).labelCorto} para validar esta categoría.`,
    }
  }
  return { tipo: 'compatible', etiqueta: 'Compatible' }
}

export interface EstadoSlot {
  tipo: 'vacio' | 'ok' | 'advertencia' | 'sin-datos' | 'error'
  etiqueta: string
  detalle?: string
  esencial: boolean
  violaciones: Violacion[]
}

/**
 * Estado por categoría de la build actual, atribuyendo cada violación a las
 * categorías que participan en ella. Se usa en el resumen y en el stepper.
 */
export function estadosDeSlots(sel: Seleccion): Record<CategoriaSlug, EstadoSlot> {
  const violaciones = evaluarBuild(sel)
  const out = {} as Record<CategoriaSlug, EstadoSlot>

  for (const slug of CATEGORIA_SLUGS) {
    const esencial = ESENCIALES.includes(slug)
    const comp = sel[slug]
    if (!comp) {
      out[slug] = {
        tipo: 'vacio',
        etiqueta: esencial ? 'Falta (esencial)' : 'Sin elegir',
        esencial,
        violaciones: [],
      }
      continue
    }

    const propias = violaciones.filter(
      (v) => v.tipos.includes(slug) && (v.origen === undefined || v.origen === slug),
    )
    const errores = propias.filter((v) => v.severity === 'error')
    const avisos = propias.filter((v) => v.severity === 'warning' && !esAvisoDeDatos(v))
    const datos = propias.filter(esAvisoDeDatos)

    if (errores.length > 0) {
      out[slug] = {
        tipo: 'error',
        etiqueta: 'Incompatible',
        detalle: mensajeLegible(errores[0].message),
        esencial,
        violaciones: propias,
      }
    } else if (avisos.length > 0) {
      out[slug] = {
        tipo: 'advertencia',
        etiqueta: 'Advertencia',
        detalle: mensajeLegible(avisos[0].message),
        esencial,
        violaciones: propias,
      }
    } else if (datos.length > 0) {
      out[slug] = {
        tipo: 'sin-datos',
        etiqueta: 'Dato no informado',
        detalle: mensajeLegible(datos[0].message),
        esencial,
        violaciones: propias,
      }
    } else {
      out[slug] = {
        tipo: 'ok',
        etiqueta: 'Compatible',
        esencial,
        violaciones: [],
      }
    }
  }

  return out
}

export interface CargaPsu {
  porcentaje: number
  tipo: 'baja' | 'optima' | 'ajustada' | 'insuficiente'
  etiqueta: string
}

/** Carga de la fuente sobre el consumo estimado (rango óptimo 50–70%). */
export function cargaPsu(sel: Seleccion): CargaPsu | null {
  const watts = sel.psu?.psu_watts
  if (!watts || watts <= 0) return null
  const consumo = sumaTdp(sel)
  const porcentaje = Math.round((consumo / watts) * 100)
  if (consumo === 0) return { porcentaje: 0, tipo: 'baja', etiqueta: 'Sin consumo calculado' }
  if (porcentaje > 90) {
    return { porcentaje, tipo: 'insuficiente', etiqueta: 'Al límite: sube la potencia' }
  }
  if (porcentaje > 70) {
    return { porcentaje, tipo: 'ajustada', etiqueta: 'Ajustada (ideal ≤ 70%)' }
  }
  if (porcentaje >= 50) {
    return { porcentaje, tipo: 'optima', etiqueta: 'Rango óptimo (50–70%)' }
  }
  return { porcentaje, tipo: 'baja', etiqueta: 'Sobredimensionada para el consumo' }
}
