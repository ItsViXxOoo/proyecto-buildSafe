import {
  wattsRecomendados,
  type CategoriaSlug,
  type ComponenteCompat,
  type Seleccion,
} from '../lib/compat-local'

/**
 * Restricciones que la build ya impone al catálogo (socket del CPU, tipo de RAM
 * de la placa, formato de la caja…). Aplicarlas por defecto evita elegir una
 * pieza incompatible; el usuario siempre puede ver el catálogo completo.
 */
export interface Restriccion {
  id: string
  etiqueta: string
  detalle: string
  test: (c: ComponenteCompat) => boolean
}

/** Orden que respeta las dependencias del motor (menos errores al armar). */
export const ORDEN_RECOMENDADO: readonly CategoriaSlug[] = [
  'cpu',
  'motherboard',
  'ram',
  'case',
  'gpu',
  'cooler',
  'storage',
  'psu',
]

/** Categorías que conviene tener elegidas antes de abrir otra. */
export const PRERREQUISITOS: Partial<Record<CategoriaSlug, CategoriaSlug[]>> = {
  motherboard: ['cpu'],
  ram: ['motherboard'],
  case: ['motherboard'],
  gpu: ['case'],
  cooler: ['cpu'],
  psu: ['cpu'],
}

export function siguienteCategoria(sel: Seleccion): CategoriaSlug | null {
  return ORDEN_RECOMENDADO.find((slug) => !sel[slug]) ?? null
}

function num(valor: number | null | undefined): number | null {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0 ? valor : null
}

export function restriccionesDeCategoria(
  slug: CategoriaSlug,
  sel: Seleccion,
): Restriccion[] {
  const out: Restriccion[] = []
  const cpu = sel.cpu
  const mb = sel.motherboard
  const ram = sel.ram
  const gpu = sel.gpu
  const caja = sel.case
  const cooler = sel.cooler

  switch (slug) {
    case 'motherboard': {
      if (cpu?.socket) {
        out.push({
          id: 'mb-socket',
          etiqueta: `Socket ${cpu.socket}`,
          detalle: `Debe coincidir con el procesador (${cpu.name}).`,
          test: (c) => c.socket == null || c.socket === cpu.socket,
        })
      }
      if (ram?.ram_type) {
        out.push({
          id: 'mb-ram',
          etiqueta: `RAM ${ram.ram_type}`,
          detalle: `Debe coincidir con la memoria elegida (${ram.name}).`,
          test: (c) => c.ram_type == null || c.ram_type === ram.ram_type,
        })
      }
      if (caja) {
        const formatos = caja.supported_form_factors ?? []
        if (formatos.length > 0) {
          out.push({
            id: 'mb-formato',
            etiqueta: 'Cabe en la caja',
            detalle: `La caja ${caja.name} admite ${formatos.join(', ')}.`,
            test: (c) =>
              c.form_factor == null || formatos.includes(c.form_factor),
          })
        }
      }
      break
    }

    case 'ram': {
      if (mb?.ram_type) {
        out.push({
          id: 'ram-tipo',
          etiqueta: mb.ram_type,
          detalle: `La placa ${mb.name} usa ${mb.ram_type}.`,
          test: (c) => c.ram_type == null || c.ram_type === mb.ram_type,
        })
      }
      if (num(mb?.memory_slots)) {
        const slots = num(mb?.memory_slots) as number
        out.push({
          id: 'ram-slots',
          etiqueta: `≤ ${slots} módulos`,
          detalle: `La placa ${mb?.name} tiene ${slots} slots de memoria.`,
          test: (c) => c.ram_modules == null || c.ram_modules <= slots,
        })
      }
      break
    }

    case 'case': {
      if (mb?.form_factor) {
        out.push({
          id: 'caja-formato',
          etiqueta: `Admite ${mb.form_factor}`,
          detalle: `La placa elegida es ${mb.form_factor} (${mb.name}).`,
          test: (c) =>
            !c.supported_form_factors ||
            c.supported_form_factors.length === 0 ||
            c.supported_form_factors.includes(mb.form_factor as string),
        })
      }
      if (num(gpu?.gpu_len_mm)) {
        const largo = num(gpu?.gpu_len_mm) as number
        out.push({
          id: 'caja-gpu',
          etiqueta: `GPU ≤ ${largo} mm`,
          detalle: `La tarjeta elegida mide ${largo} mm (${gpu?.name}).`,
          test: (c) => c.max_gpu_len_mm == null || c.max_gpu_len_mm >= largo,
        })
      }
      if (num(cooler?.cooler_height_mm)) {
        const alto = num(cooler?.cooler_height_mm) as number
        out.push({
          id: 'caja-cooler',
          etiqueta: `Cooler ≤ ${alto} mm`,
          detalle: `El disipador elegido mide ${alto} mm (${cooler?.name}).`,
          test: (c) => c.max_cooler_height_mm == null || c.max_cooler_height_mm >= alto,
        })
      }
      break
    }

    case 'gpu': {
      if (num(caja?.max_gpu_len_mm)) {
        const max = num(caja?.max_gpu_len_mm) as number
        out.push({
          id: 'gpu-largo',
          etiqueta: `≤ ${max} mm`,
          detalle: `La caja ${caja?.name} admite tarjetas de hasta ${max} mm.`,
          test: (c) => c.gpu_len_mm == null || c.gpu_len_mm <= max,
        })
      }
      break
    }

    case 'cooler': {
      if (cpu?.socket) {
        out.push({
          id: 'cooler-socket',
          etiqueta: `Socket ${cpu.socket}`,
          detalle: `El disipador debe soportar el socket del procesador (${cpu.name}).`,
          test: (c) =>
            !c.cooler_sockets ||
            c.cooler_sockets.length === 0 ||
            c.cooler_sockets.includes(cpu.socket as string),
        })
      }
      if (num(caja?.max_cooler_height_mm)) {
        const max = num(caja?.max_cooler_height_mm) as number
        out.push({
          id: 'cooler-alto',
          etiqueta: `≤ ${max} mm`,
          detalle: `La caja ${caja?.name} admite disipadores de hasta ${max} mm.`,
          test: (c) => c.cooler_height_mm == null || c.cooler_height_mm <= max,
        })
      }
      break
    }

    case 'psu': {
      const watts = wattsRecomendados(sel)
      if (watts > 0) {
        out.push({
          id: 'psu-watts',
          etiqueta: `≥ ${watts} W`,
          detalle:
            'Potencia recomendada para el consumo estimado de la build (TDP + 30%).',
          test: (c) => c.psu_watts == null || c.psu_watts >= watts,
        })
      }
      break
    }

    default:
      break
  }

  return out
}

export function cumpleRestricciones(
  c: ComponenteCompat,
  restricciones: readonly Restriccion[],
): boolean {
  return restricciones.every((r) => r.test(c))
}
