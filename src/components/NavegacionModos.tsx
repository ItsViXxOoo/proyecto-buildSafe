import { NavegacionSegmentada } from './NavegacionSegmentada'

const modos = [
  { to: '/builder-rapido', icono: 'bolt', label: 'Modo Rápido', end: false },
  { to: '/builder-avanzado', icono: 'tune', label: 'Modo Avanzado' },
] as const

export function NavegacionModos() {
  return <NavegacionSegmentada etiqueta="Modo del PC Builder" enlaces={modos} className="modos-nav" />
}
