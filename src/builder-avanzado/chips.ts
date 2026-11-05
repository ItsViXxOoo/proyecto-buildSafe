import { stEsHdd, stEsNvme } from '../lib/recomendacion-core'
import type { CategoriaSlug, ComponenteCompat } from '../lib/compat-local'

export interface Chip {
  id: string
  label: string
  grupo: string
  test: (c: ComponenteCompat) => boolean
}

const specsDe = (c: ComponenteCompat): Record<string, unknown> =>
  (c.specs ?? {}) as Record<string, unknown>

const texto = (c: ComponenteCompat, clave: string): string =>
  String(specsDe(c)[clave] ?? '')

const unicos = (valores: (string | null)[]): string[] =>
  Array.from(new Set(valores.filter((v): v is string => Boolean(v))))

export type FabricanteGpu = 'NVIDIA' | 'AMD' | 'Intel' | 'Otras'

export function fabricanteGpu(c: ComponenteCompat): FabricanteGpu {
  const nombre = c.name
  if (/\b(rtx|gtx|quadro|nvidia)\b/i.test(nombre)) return 'NVIDIA'
  if (/\b(rx|radeon|amd)\b/i.test(nombre)) return 'AMD'
  if (/\barc\b/i.test(nombre)) return 'Intel'
  return 'Otras'
}

function esLiquida(c: ComponenteCompat): boolean {
  return /l[ií]quida/i.test(texto(c, 'type_name'))
}

function esAire(c: ComponenteCompat): boolean {
  return /ventilador|aire/i.test(texto(c, 'type_name'))
}

/**
 * Chips de filtro por categoría, derivados del catálogo real (no de valores
 * hardcodeados): si una opción no existe en los datos, no se muestra.
 */
export function chipsDeCategoria(
  slug: CategoriaSlug,
  comps: ComponenteCompat[],
): Chip[] {
  const chips: Chip[] = []
  const push = (id: string, label: string, grupo: string, test: Chip['test']) => {
    if (comps.some(test)) chips.push({ id, label, grupo, test })
  }

  switch (slug) {
    case 'cpu': {
      for (const socket of unicos(comps.map((c) => c.socket))) {
        push(`socket:${socket}`, `Socket ${socket}`, 'socket', (c) => c.socket === socket)
      }
      break
    }
    case 'motherboard': {
      for (const socket of unicos(comps.map((c) => c.socket))) {
        push(`socket:${socket}`, `Socket ${socket}`, 'socket', (c) => c.socket === socket)
      }
      for (const chipset of unicos(comps.map((c) => c.chipset))) {
        const total = comps.filter((c) => c.chipset === chipset).length
        if (total >= 3) {
          push(`chipset:${chipset}`, chipset, 'chipset', (c) => c.chipset === chipset)
        }
      }
      for (const ff of ['ATX', 'Micro-ATX', 'Mini-ITX', 'E-ATX']) {
        push(`ff:${ff}`, ff, 'formato', (c) => c.form_factor === ff)
      }
      break
    }
    case 'ram': {
      for (const tipo of unicos(comps.map((c) => c.ram_type))) {
        push(`tipo:${tipo}`, tipo, 'tipo', (c) => c.ram_type === tipo)
      }
      push('vel:6000', '6000 MHz+', 'velocidad', (c) => (c.speed_mts ?? 0) >= 6000)
      push('vel:5600', '5600 MHz+', 'velocidad', (c) => (c.speed_mts ?? 0) >= 5600)
      break
    }
    case 'gpu': {
      for (const fabricante of ['NVIDIA', 'AMD', 'Intel']) {
        push(
          `marca:${fabricante}`,
          fabricante,
          'fabricante',
          (c) => fabricanteGpu(c) === fabricante,
        )
      }
      break
    }
    case 'storage': {
      push('st:nvme', 'NVMe SSD', 'tipo', (c) => !stEsHdd(c) && stEsNvme(c))
      push('st:sata-ssd', 'SSD SATA', 'tipo', (c) => !stEsHdd(c) && !stEsNvme(c))
      push('st:hdd', 'HDD', 'tipo', (c) => stEsHdd(c))
      break
    }
    case 'case': {
      for (const ff of ['ATX', 'Micro-ATX', 'Mini-ITX', 'E-ATX']) {
        push(
          `soporta:${ff}`,
          ff,
          'formato',
          (c) => (c.supported_form_factors ?? []).includes(ff),
        )
      }
      break
    }
    case 'psu': {
      for (const cert of ['80PLUS Titanium', '80PLUS Platinum', '80PLUS Gold', '80PLUS Bronze']) {
        const etiqueta = cert.replace('80PLUS ', '80+ ')
        push(
          `cert:${cert}`,
          etiqueta,
          'certificacion',
          (c) => texto(c, 'certification_unicode').includes(cert),
        )
      }
      for (const vatios of [550, 650, 750, 850, 1000]) {
        push(
          `w:${vatios}`,
          `${vatios}W+`,
          'potencia',
          (c) => (c.psu_watts ?? 0) >= vatios,
        )
      }
      push('modular', 'Modular', 'cableado', (c) => specsDe(c)['is_modular'] === true)
      break
    }
    case 'cooler': {
      push('cool:aire', 'Aire', 'tipo', esAire)
      push('cool:liquida', 'Líquida (AIO)', 'tipo', esLiquida)
      push(
        'cool:am5',
        'Socket AM5',
        'socket',
        (c) => (c.cooler_sockets ?? []).includes('AM5'),
      )
      push(
        'cool:lga1700',
        'Socket LGA 1700',
        'socket',
        (c) => (c.cooler_sockets ?? []).includes('LGA 1700'),
      )
      break
    }
  }

  return chips
}
