import { explicarTermino } from '../lib/glosario'
import type { FragmentoLectura } from '../lib/terminosLectura'
import { TerminoTecnico } from './TerminoTecnico'

export function TextoConAyuda({ fragmentos }: { fragmentos: FragmentoLectura[] }) {
  return fragmentos.map(({ texto, termino }, i) => termino
    ? <TerminoTecnico key={i} termino={texto} definicion={explicarTermino(termino)} enTexto />
    : texto)
}
