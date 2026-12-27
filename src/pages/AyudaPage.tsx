import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AyudaContextual } from '../components/AyudaContextual'
import { CabeceraPagina } from '../components/CabeceraPagina'
import { GLOSARIO_COMPLETO } from '../lib/glosario'
import { normalizarBusqueda } from '../lib/catalogo'

const SECCIONES = [
  { nombre: 'Modo Rápido', ruta: '/builder-rapido', ayuda: 'Elegí cuánto querés gastar y para qué vas a usar la PC. BuildSafe te propone piezas como punto de partida.' },
  { nombre: 'Modo Avanzado', ruta: '/builder-avanzado', ayuda: 'Elegí cada pieza. Las revisiones de compatibilidad ayudan a detectar si encajan, se conectan y tienen potencia suficiente.' },
  { nombre: 'Comparador', ruta: '/comparador', ayuda: 'Poné hasta cuatro modelos del mismo tipo lado a lado. Podés abrir una explicación junto a los datos técnicos.' },
  { nombre: 'Simulador', ruta: '/simulador', ayuda: 'Elegí un uso y las piezas que conocés. Al pulsar «Calcular rendimiento», obtenés un índice orientativo y podés ver qué pieza conviene revisar.' },
  { nombre: 'Montajes', ruta: '/montajes', ayuda: 'Explorá configuraciones que publicó la comunidad. Podés guardar las que te interesen para consultarlas desde tu biblioteca.' },
  { nombre: 'Guías', ruta: '/guias', ayuda: 'Leé explicaciones sobre armado, compatibilidad y elección de piezas, escritas por el equipo o la comunidad.' },
] as const

export function AyudaPage() {
  const [busqueda, setBusqueda] = useState('')
  const consulta = normalizarBusqueda(busqueda)
  const resultados = GLOSARIO_COMPLETO.filter(([termino]) => normalizarBusqueda(termino).includes(consulta))

  return (
    <div className="herramienta-page">
      <div className="container herramienta-container">
        <CabeceraPagina titulo="Ayuda y glosario" icono="help"
          descripcion="Buscá lo que significa una palabra técnica o descubrí qué podés hacer en cada herramienta." />
        <div className="herramienta-layout">
          <section className="herramienta-panel" aria-labelledby="ayuda-secciones">
            <h2 id="ayuda-secciones">Qué podés hacer en BuildSafe</h2>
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
            {resultados.length === 0 && <p className="herramienta-nota">No encontramos ese término. Probá con otra palabra.</p>}
            {resultados.map(([termino, definicion]) => (
              <AyudaContextual key={termino} titulo={termino}><p>{definicion}</p></AyudaContextual>
            ))}
          </section>
        </div>
      </div>
    </div>
  )
}
