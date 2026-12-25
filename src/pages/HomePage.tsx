import { Link } from 'react-router-dom'
import { HomeCompatibilityDemo } from './HomeCompatibilityDemo'
import { IconoInterfaz as Icono } from '../components/IconoInterfaz'
import { ModosArmado } from '../components/ModosArmado'
import './home.css'

const revisiones = [
  { icono: 'memory', titulo: 'Procesador y placa madre', descripcion: 'Comparamos el socket, el conector físico que debe coincidir.' },
  { icono: 'view_stream', titulo: 'Memoria RAM', descripcion: 'Revisamos el tipo de memoria y cuántos módulos admite la placa.' },
  { icono: 'aspect_ratio', titulo: 'Espacio en el gabinete', descripcion: 'Contrastamos dimensiones y formatos con lo que admite la caja.' },
  { icono: 'power', titulo: 'Fuente de poder', descripcion: 'Contrastamos la potencia con el consumo estimado del armado.' },
] as const

const herramientas = [
  {
    id: 'comparador',
    titulo: 'Comparador',
    icono: 'compare_arrows',
    ruta: '/comparador',
    descripcion: 'Poné hasta cuatro piezas del mismo tipo lado a lado. Empezá por el precio y los datos clave, y abrí las especificaciones completas cuando las necesites.',
    accion: 'Comparar componentes',
  },
  {
    id: 'simulador',
    titulo: 'Simulador',
    icono: 'speed',
    ruta: '/simulador',
    descripcion: 'Elegí un uso y evaluá las piezas que ya tenés en mente. El índice orientativo te ayuda a identificar qué área conviene revisar primero.',
    accion: 'Simular una PC',
  },
  {
    id: 'montajes',
    titulo: 'Montajes de la comunidad',
    icono: 'desktop_windows',
    ruta: '/montajes',
    descripcion: 'Explorá configuraciones publicadas por otras personas, consultá sus piezas y guardá las que te sirvan de referencia.',
    accion: 'Explorar montajes',
  },
  {
    id: 'guias',
    titulo: 'Guías y análisis',
    icono: 'menu_book',
    ruta: '/guias',
    descripcion: 'Buscá explicaciones sobre compatibilidad, rendimiento y elección de componentes antes de comprar o actualizar un equipo.',
    accion: 'Leer guías',
  },
] as const

const preguntas = [
  {
    titulo: '¿Qué significa que una pieza sea compatible?',
    respuesta: 'Significa que cumple las comprobaciones aplicables con los datos disponibles, como el conector del procesador, el tipo de memoria y el espacio del gabinete. Cuando falte un dato, confirmá esa especificación en la ficha del fabricante.',
  },
  {
    titulo: '¿Qué incluye el presupuesto del armador?',
    respuesta: 'El presupuesto se destina a las piezas de la torre. Calculá por separado el monitor, los periféricos y el sistema operativo. Los precios se muestran como referencias en dólares y pueden variar según la tienda.',
  },
  {
    titulo: '¿El simulador me dice cuántos FPS voy a tener?',
    respuesta: 'El simulador calcula un índice de 0 a 100 con los datos disponibles y el uso que selecciones. Los FPS, o cuadros por segundo, dependen del juego, la calidad gráfica y los controladores. Para conocerlos, consultá mediciones hechas en una configuración similar.',
  },
  {
    titulo: '¿Puedo planificar una mejora para una PC que ya tengo?',
    respuesta: 'Sí. En el Modo Avanzado podés elegir las piezas que ya tenés si están en el catálogo y evaluar alternativas para el componente que querés cambiar.',
  },
  {
    titulo: '¿Cuándo necesito crear una cuenta?',
    respuesta: 'Podés usar el armador, el Comparador y el Simulador, y leer las guías sin iniciar sesión. La cuenta te permite guardar tus configuraciones, marcar montajes y publicar guías o montajes.',
  },
] as const

export function HomePage() {
  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="inicio-titulo">
        <div className="home-wrap home-hero-interior">
          <div className="home-hero-texto">
            <h1 id="inicio-titulo">
              Armá tu PC.<br />
              Elegí con <em>confianza.</em>
            </h1>
            <p>Diseñá una PC para tu presupuesto. Compará piezas, revisá la compatibilidad y guardá tu configuración antes de decidir qué comprar.</p>
            <div className="home-acciones">
              <Link to="/builder" className="home-boton home-boton-principal">
                Armar mi PC <Icono nombre="arrow_forward" />
              </Link>
              <Link to="/#como-funciona" className="home-boton home-boton-contorno">
                Cómo funciona <Icono nombre="arrow_downward" />
              </Link>
            </div>
            <p className="home-hero-aclaracion"><Icono nombre="check_circle" /> Podés empezar sin crear una cuenta.</p>
          </div>

          <div className="home-hero-visual">
            <img
              className="home-hero-imagen"
              src="/landing-torre-azul.webp"
              alt="Torre de PC de color grafito con un panel lateral que deja ver sus componentes"
              width={1536}
              height={1024}
              fetchPriority="high"
            />
            <div className="home-hero-revision">
              <span className="home-hero-revision-icono"><Icono nombre="verified" /></span>
              <div>
                <strong>Procesador y placa madre</strong>
                <span>Ejemplo de revisión · Socket compatible</span>
              </div>
            </div>
          </div>
        </div>
        <nav className="home-wrap home-hero-atajos" aria-label="Secciones de Inicio">
          <Link to="/#proyecto"><Icono nombre="memory" /> Qué revisa BuildSafe <Icono nombre="arrow_outward" /></Link>
          <Link to="/#como-funciona"><Icono nombre="tune" /> Modos de armado <Icono nombre="arrow_outward" /></Link>
          <Link to="/#herramientas"><Icono nombre="grid_view" /> Herramientas y comunidad <Icono nombre="arrow_outward" /></Link>
        </nav>
      </section>

      <section className="home-wrap home-seccion home-proyecto" aria-labelledby="proyecto">
        <div className="home-proyecto-foto">
          <img
            src="/landing-componentes.webp"
            alt="Placa madre, procesador y módulos de memoria sobre una mesa de trabajo"
            width={1536}
            height={1024}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="home-proyecto-texto">
          <h2 id="proyecto" tabIndex={-1}>Qué revisa BuildSafe antes de que compres</h2>
          <p>BuildSafe reúne un catálogo de componentes, un armador y un motor de compatibilidad para ayudarte a planificar una PC nueva o actualizar la que ya tenés.</p>
          <dl className="home-revisiones">
            {revisiones.map(({ icono, titulo, descripcion }) => (
              <div key={titulo}>
                <Icono nombre={icono} />
                <div><dt>{titulo}</dt><dd>{descripcion}</dd></div>
              </div>
            ))}
          </dl>
          <Link to="/#demostracion" className="home-enlace">Ver un ejemplo de revisión <Icono nombre="arrow_forward" /></Link>
        </div>
      </section>

      <section className="home-modos-banda" aria-labelledby="como-funciona">
        <div className="home-wrap home-seccion">
          <div className="home-seccion-intro">
            <h2 id="como-funciona" tabIndex={-1}>Elegí cómo querés armar tu PC</h2>
            <p>Podés partir de una recomendación guiada o elegir cada componente desde el catálogo. Los dos modos te permiten revisar el armado y guardarlo en tu cuenta.</p>
          </div>
          <ModosArmado nivel="h3" />
        </div>
      </section>

      <HomeCompatibilityDemo />

      <section className="home-wrap home-seccion home-herramientas-seccion" aria-labelledby="herramientas">
        <div className="home-seccion-intro">
          <h2 id="herramientas" tabIndex={-1}>Herramientas para decidir mejor</h2>
          <p>Usá el catálogo para comparar alternativas y apoyate en la comunidad cuando necesites una referencia o una explicación.</p>
        </div>
        <div className="home-herramientas">
          {herramientas.map(({ id, titulo, icono, ruta, descripcion, accion }) => (
            <article key={id} className={`home-herramienta home-herramienta--${id}`}>
              <span className="home-herramienta-icono"><Icono nombre={icono} /></span>
              <h3>{titulo}</h3>
              <p>{descripcion}</p>
              {id === 'comparador' && (
                <div className="home-visual-comparador">
                  <div><Icono nombre="memory" /><strong>Modelo A</strong><span>Precio y rendimiento</span></div>
                  <div><Icono nombre="memory" /><strong>Modelo B</strong><span>Datos para comparar</span></div>
                </div>
              )}
              {id === 'simulador' && (
                <div className="home-visual-simulador" aria-hidden="true">
                  <span>Procesador<i /></span>
                  <span>Gráfica<i /></span>
                  <span>Memoria<i /></span>
                </div>
              )}
              <Link to={ruta} className="home-enlace">{accion} <Icono nombre="arrow_outward" /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="home-wrap home-seccion home-faq" aria-labelledby="preguntas-frecuentes">
        <div>
          <h2 id="preguntas-frecuentes" tabIndex={-1}>Preguntas frecuentes</h2>
          <p>Qué podés esperar de una recomendación y cómo usarla para tomar una decisión de compra.</p>
        </div>
        <div className="home-preguntas">
          {preguntas.map(({ titulo, respuesta }) => (
            <details key={titulo}>
              <summary><span>{titulo}</span><Icono nombre="expand_more" /></summary>
              <p>{respuesta}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="home-cierre" aria-labelledby="home-cierre-titulo">
        <div className="home-wrap home-cierre-interior">
          <div>
            <h2 id="home-cierre-titulo">Empezá tu próxima configuración.</h2>
            <p>Elegí cómo armarla y revisá tus opciones antes de comprar.</p>
          </div>
          <Link to="/builder" className="home-boton home-boton-principal">
            Armar mi PC <Icono nombre="arrow_forward" />
          </Link>
        </div>
      </section>
    </div>
  )
}
