import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AyudaContextual } from '../components/AyudaContextual'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { GLOSARIO_COMPLETO } from '../lib/glosario'
import { normalizarBusqueda } from '../lib/catalogo'

const SECCIONES = [
  { nombre: 'Modo Rápido', ruta: '/builder-rapido', ayuda: 'Elige cuánto quieres gastar y para qué vas a usar la PC. BuildSafe te propone piezas como punto de partida.' },
  { nombre: 'Modo Avanzado', ruta: '/builder-avanzado', ayuda: 'Elige cada pieza. Las revisiones de compatibilidad ayudan a detectar si encajan, se conectan y tienen potencia suficiente.' },
  { nombre: 'Comparador', ruta: '/comparador', ayuda: 'Compara hasta cuatro modelos del mismo tipo. Selecciona un término técnico para consultar su significado.' },
  { nombre: 'Simulador', ruta: '/simulador', ayuda: 'Selecciona un uso y los componentes. Pulsa «Calcular puntaje» para ver el resultado orientativo y cuánto aporta cada pieza.' },
  { nombre: 'Montajes', ruta: '/montajes', ayuda: 'Explora configuraciones que publicó la comunidad. Puedes guardar las que te interesen para consultarlas desde tu biblioteca.' },
  { nombre: 'Guías', ruta: '/guias', ayuda: 'Lee explicaciones sobre armado, compatibilidad y elección de piezas, escritas por el equipo o la comunidad.' },
] as const

export function AyudaPage() {
  const [busqueda, setBusqueda] = useState('')
  const consulta = normalizarBusqueda(busqueda)
  const resultados = GLOSARIO_COMPLETO.filter(([termino]) => normalizarBusqueda(termino).includes(consulta))

  return (
    <div className="herramienta-page">
      <div className="container herramienta-container">
        <CabeceraPagina titulo="Ayuda y glosario" icono="help"
          descripcion="Busca lo que significa una palabra técnica o descubre qué puedes hacer en cada herramienta." />
        <div className="herramienta-layout">
          <section className="herramienta-panel" aria-labelledby="ayuda-secciones">
            <h2 id="ayuda-secciones">Qué puedes hacer en BuildSafe</h2>
            {SECCIONES.map(({ nombre, ruta, ayuda }) => (
              <AyudaContextual key={ruta} titulo={nombre}>
                <p>{ayuda}</p>
                <Link to={ruta}>Abrir {nombre}</Link>
              </AyudaContextual>
            ))}
          </section>
          <section className="herramienta-panel" aria-labelledby="ayuda-glosario">
            <h2 id="ayuda-glosario">Glosario de componentes</h2>
            <label className="herramienta-campo">
              Buscar un término
              <input type="search" value={busqueda} placeholder="Por ejemplo, socket"
                onChange={(e) => setBusqueda(e.target.value)} />
            </label>
            <p className="herramienta-solo-lector" role="status">{resultados.length} términos encontrados</p>
            {resultados.length === 0 && <p className="herramienta-nota">No encontramos ese término. Prueba con otra palabra.</p>}
            {resultados.map(([termino, definicion]) => (
              <AyudaContextual key={termino} titulo={termino}><p>{definicion}</p></AyudaContextual>
            ))}
          </section>
        </div>
      </div>
    </div>
  )
}
