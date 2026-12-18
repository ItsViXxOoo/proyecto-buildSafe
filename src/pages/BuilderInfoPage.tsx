import { Link } from 'react-router-dom'

const MODOS = [
  {
    id: 'rapido',
    icono: 'bolt',
    titulo: 'Modo Rápido',
    descripcion:
      'Para vos si querés una PC lista sin pensar en piezas. Contanos tu presupuesto y para qué la vas a usar, y armamos una configuración completa.',
    caracteristicas: [
      'No necesitás saber de tecnología',
      'Lista en menos de 1 minuto',
      'Podés cambiar cualquier pieza',
    ],
    cta: 'Iniciar Modo Rápido',
    ruta: '/builder-rapido/presupuesto',
    recomendado: true,
  },
  {
    id: 'avanzado',
    icono: 'build',
    titulo: 'Modo Avanzado',
    descripcion:
      'Para vos si ya sabés qué querés. Elegí cada pieza y revisá la compatibilidad mientras armás la PC.',
    caracteristicas: [
      'Elegís pieza por pieza',
      'Avisos de compatibilidad al instante',
      'Ideal si tenés preferencias o piezas en mente',
    ],
    cta: 'Iniciar Modo Avanzado',
    ruta: '/builder-avanzado',
    recomendado: false,
  },
]

const BENEFICIOS = [
  {
    icono: 'verified_user',
    titulo: 'Piezas que encajan',
    descripcion:
      'Revisamos que el procesador, la placa, la memoria y la fuente sean compatibles antes de que compres.',
  },
  {
    icono: 'savings',
    titulo: 'Presupuesto bien usado',
    descripcion:
      'Te mostramos en qué conviene gastar según tu uso, y qué ajustamos si el dinero no alcanza.',
  },
  {
    icono: 'menu_book',
    titulo: 'Datos claros',
    descripcion:
      'Precios del catálogo y explicaciones simples: sabés qué estás eligiendo y por qué.',
  },
]

export function BuilderInfoPage() {
  return (
    <div className="builder-info">
      <section className="builder-info-hero container">
        <h1>Elegí cómo querés armar tu PC</h1>
        <p>
          Dos caminos, la misma seguridad: en ambos revisamos que las piezas sean
          compatibles. Elegí el que se adapte a lo que sabés y al tiempo que
          querés dedicarle.
        </p>
      </section>

      <section className="modos-comparacion container">
        <div className="modos-grid">
          {MODOS.map((modo) => (
            <article
              key={modo.id}
              className={`modo-card ${modo.recomendado ? 'recomendado' : ''}`}
            >
              <div className="modo-icono">
                <span className="material-symbols-outlined">{modo.icono}</span>
              </div>
              <h2>{modo.titulo}</h2>
              <p className="modo-descripcion">{modo.descripcion}</p>
              <ul className="modo-checklist">
                {modo.caracteristicas.map((caracteristica) => (
                  <li key={caracteristica}>
                    <span className="material-symbols-outlined">check_circle</span>
                    {caracteristica}
                  </li>
                ))}
              </ul>
              <Link
                to={modo.ruta}
                className={`btn ${modo.recomendado ? 'btn-primary' : 'btn-outline'} modo-cta`}
              >
                {modo.cta}
                <span className="material-symbols-outlined">
                  {modo.recomendado ? 'arrow_forward' : 'tune'}
                </span>
              </Link>
            </article>
          ))}
        </div>
        <p className="modos-ayuda">
          Si es tu primera PC, empezá por el Modo Rápido. Siempre podés cambiar
          al Avanzado después.
        </p>
      </section>

      <section className="beneficios-section">
        <div className="container">
          <h2>¿Por qué usar BuildSafe?</h2>
          <div className="beneficios-grid">
            {BENEFICIOS.map((beneficio) => (
              <article key={beneficio.titulo} className="beneficio-card card">
                <span className="material-symbols-outlined beneficio-icono">
                  {beneficio.icono}
                </span>
                <h3>{beneficio.titulo}</h3>
                <p>{beneficio.descripcion}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
