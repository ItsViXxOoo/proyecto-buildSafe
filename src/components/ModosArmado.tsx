import { Link } from 'react-router-dom'
import { IconoInterfaz } from './IconoInterfaz'

const modos = [
  {
    id: 'rapido',
    titulo: 'Modo Rápido',
    icono: 'bolt',
    descripcion: 'Una configuración de partida si estás armando tu primera PC o todavía no tenés una lista de piezas.',
    pasos: ['Indicá tu presupuesto y el uso del equipo.', 'Elegí tu monitor y las opciones que te interesan.', 'Revisá la recomendación y ajustá las piezas.'],
    ruta: '/builder-rapido',
    accion: 'Empezar con ayuda',
  },
  {
    id: 'avanzado',
    titulo: 'Modo Avanzado',
    icono: 'tune',
    descripcion: 'Un espacio para armar tu PC pieza por pieza y evaluar cambios sobre tu propia configuración.',
    pasos: ['Buscá y filtrá por categoría en el catálogo.', 'Revisá los avisos a medida que agregás piezas.', 'Consultá el total y guardá el armado para retomarlo.'],
    ruta: '/builder-avanzado',
    accion: 'Elegir las piezas',
  },
] as const

export function ModosArmado({ nivel = 'h2' }: { nivel?: 'h2' | 'h3' }) {
  const Titulo = nivel

  return (
    <div className="modos-armado">
      {modos.map(({ id, titulo, icono, descripcion, pasos, ruta, accion }) => (
        <article className={`modo-armado modo-armado--${id}`} key={id}>
          <span className="modo-armado-icono">
            <IconoInterfaz nombre={icono} />
          </span>
          <Titulo>{titulo}</Titulo>
          <p>{descripcion}</p>
          <ul>
            {pasos.map((paso) => <li key={paso}><IconoInterfaz nombre="check" /> {paso}</li>)}
          </ul>
          <Link to={ruta} className={`btn ${id === 'rapido' ? 'btn-primary' : 'btn-ghost'}`}>
            {accion} <IconoInterfaz nombre="arrow_forward" />
          </Link>
        </article>
      ))}
    </div>
  )
}
