import { NavegacionSegmentada } from './NavegacionSegmentada'

const herramientas = [
  { to: '/comparador', icono: 'compare_arrows', label: 'Comparador' },
  { to: '/simulador', icono: 'speed', label: 'Simulador' },
] as const

export function NavegacionHerramientas() {
  return <NavegacionSegmentada etiqueta="Herramientas de BuildSafe" enlaces={herramientas} />
}
