import { Link } from 'react-router-dom'

export function HomePage() {
  return (
    <div className="home">
      <section className="hero container">
        <div className="hero-copy">
          <span className="badge">Te avisamos si las piezas no encajan</span>
          <h1>Armá tu PC sin miedo</h1>
          <p>
            Contanos cuánto querés gastar y para qué la vas a usar. Nosotros
            elegimos las piezas, te explicamos por qué y revisamos que todo sea
            compatible antes de comprar.
          </p>
          <div className="hero-actions">
            <Link to="/registro" className="btn btn-primary">
              Armar mi PC
            </Link>
            <a href="#como-funciona" className="btn btn-ghost">
              Ver cómo funciona
            </a>
          </div>
        </div>
        <div className="hero-visual">
          <div className="pc-frame" aria-hidden="true">
            <span className="material-symbols-outlined">computer</span>
          </div>
          <div className="compat-card">
            <span className="compat-dot" />
            <div>
              <strong>Piezas compatibles</strong>
              <span>0 problemas detectados</span>
            </div>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="section container">
        <h2>¿Cómo funciona?</h2>
        <p className="section-lead">
          Tres pasos simples. No necesitás saber de tecnología: nosotros te
          explicamos cada elección.
        </p>
        <div className="steps">
          <article className="step card">
            <span className="material-symbols-outlined">quiz</span>
            <h3>Contanos qué necesitás</h3>
            <p>
              Presupuesto, uso y monitor. Con esas respuestas ya podemos armar
              una PC pensada para vos.
            </p>
          </article>
          <article className="step card">
            <span className="material-symbols-outlined">auto_awesome</span>
            <h3>Elegimos las piezas</h3>
            <p>
              Buscamos la mejor combinación para tu bolsillo y te mostramos el
              motivo de cada elección.
            </p>
          </article>
          <article className="step card">
            <span className="material-symbols-outlined">fact_check</span>
            <h3>Revisá y guardá</h3>
            <p>
              Te avisamos si algo no encaja. Podés cambiar piezas, guardar tu PC
              o descargar la lista.
            </p>
          </article>
        </div>
      </section>

      <section className="section container">
        <div className="help-card card">
          <span className="material-symbols-outlined">help</span>
          <h2>¿No sabés qué elegir?</h2>
          <p>
            Empezá por el Modo Rápido: te guiamos paso a paso, con palabras
            simples y sin compromiso.
          </p>
          <Link to="/builder" className="btn btn-primary">
            Ver los dos modos
          </Link>
        </div>
      </section>
    </div>
  )
}
