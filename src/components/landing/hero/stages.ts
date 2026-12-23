import {
  CheckCircle2,
  Gamepad2,
  Monitor,
  SlidersHorizontal,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export type HeroStage = {
  id: string
  step: string
  title: string
  description: string
  chip: string
  icon: LucideIcon
}

/**
 * Las 5 placas del núcleo corresponden a los pasos del Modo Rápido.
 * El orden del array va de abajo hacia arriba en la pila isométrica:
 * el último (Resultado) es la placa principal, arriba de todo.
 */
export const HERO_STAGES: HeroStage[] = [
  {
    id: 'presupuesto',
    step: '01',
    title: 'Presupuesto',
    description:
      'Elegís cuánto querés gastar: de US$ 300 a US$ 5.000, solo por la torre.',
    chip: 'US$ 300–5.000',
    icon: Wallet,
  },
  {
    id: 'uso',
    step: '02',
    title: 'Uso',
    description:
      'Gaming, trabajo y estudio, edición de video o streaming: nos contás para qué la vas a usar.',
    chip: 'Gaming · Trabajo · Edición',
    icon: Gamepad2,
  },
  {
    id: 'monitor',
    step: '03',
    title: 'Monitor',
    description:
      'Full HD, 2K o 4K: nos dice cuánta potencia necesita tu PC para rendir bien.',
    chip: 'Full HD · 2K · 4K',
    icon: Monitor,
  },
  {
    id: 'extras',
    step: '04',
    title: 'Extras',
    description:
      'RGB, WiFi, overclock y si preferís velocidad, equilibrio o silencio.',
    chip: 'RGB · WiFi · Overclock',
    icon: SlidersHorizontal,
  },
  {
    id: 'resultado',
    step: '05',
    title: 'Resultado',
    description:
      'Ves tu PC recomendada, con el porqué de cada pieza y el precio total.',
    chip: '8 reglas verificadas',
    icon: CheckCircle2,
  },
]
