import { ArrowRight, ChevronDown, ShieldCheck } from 'lucide-react'
import { m, useReducedMotion, type Variants } from 'motion/react'
import { Link } from 'react-router-dom'
import { CoreVisual } from './CoreVisual'
import './hero-core.css'

const CONTAINER =
  'tw:mx-auto tw:w-full tw:max-w-6xl tw:px-5 tw:sm:px-6 tw:lg:px-8'

const BTN_PRIMARY =
  'tw:group tw:inline-flex tw:min-h-11 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:bg-brand-600 tw:px-6 tw:py-3 tw:text-sm tw:font-semibold tw:text-white tw:shadow-glow tw:transition-all tw:duration-200 tw:hover:-translate-y-0.5 tw:hover:bg-brand-700 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-brand-600'

const BTN_SECONDARY =
  'tw:group tw:inline-flex tw:min-h-11 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white/80 tw:px-6 tw:py-3 tw:text-sm tw:font-semibold tw:text-slate-700 tw:shadow-sm tw:transition-all tw:duration-200 tw:hover:-translate-y-0.5 tw:hover:border-brand-200 tw:hover:bg-white tw:hover:text-brand-700 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-brand-600'

const METRICS = [
  { value: '8', label: 'reglas de compatibilidad' },
  { value: '2', label: 'modos de armado' },
  { value: 'US$ 300–5.000', label: 'presupuesto de la torre' },
]

const EASE = [0.22, 1, 0.36, 1] as const

export function BuildSafeHero() {
  const reduce = useReducedMotion()
  const sinMovimiento = reduce === true

  const container: Variants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: sinMovimiento ? 0 : 0.08,
        delayChildren: 0.04,
      },
    },
  }

  const item: Variants = {
    hidden: sinMovimiento ? { opacity: 1 } : { opacity: 0, y: 16 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: sinMovimiento ? 0 : 0.55, ease: EASE },
    },
  }

  const visual: Variants = {
    hidden: sinMovimiento ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.985 },
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: sinMovimiento ? 0 : 0.7, ease: EASE, delay: 0.08 },
    },
  }

  return (
    <section className="bs-hero tw:relative tw:overflow-hidden">
      <div aria-hidden="true" className="tw:pointer-events-none tw:absolute tw:inset-0">
        <div className="bs-hero-bg" />
        <div className="bs-hero-glow bs-hero-glow--blue" />
        <div className="bs-hero-glow bs-hero-glow--violet" />
      </div>

      <div
        className={`${CONTAINER} tw:relative tw:pb-16 tw:pt-10 tw:sm:pb-20 tw:sm:pt-14 tw:lg:pb-24 tw:lg:pt-16`}
      >
        <div className="tw:grid tw:items-center tw:gap-10 tw:lg:grid-cols-[1.02fr_0.98fr] tw:lg:gap-8 tw:xl:gap-12">
          {/* Copy */}
          <m.div
            variants={container}
            initial={sinMovimiento ? false : 'hidden'}
            animate="show"
            className="tw:relative tw:z-10"
          >
            <m.div variants={item}>
              <span className="bs-hero-eyebrow">
                <ShieldCheck aria-hidden="true" />
                Compatibilidad verificada
              </span>
            </m.div>

            <m.h1 variants={item} className="bs-hero-title">
              Armá tu PC
              <br />
              sin miedo:
              <br />
              <span className="home-gradient-text">piezas que encajan.</span>
            </m.h1>

            <m.p variants={item} className="bs-hero-lead">
              Contanos cuánto querés gastar y para qué la vas a usar. BuildSafe
              elige las piezas por vos, te explica cada decisión y revisa que
              todo encaje antes de que compres.
            </m.p>

            <m.div variants={item} className="bs-hero-ctas">
              <Link to="/builder-rapido/presupuesto" className={BTN_PRIMARY}>
                Armar mi PC
                <ArrowRight
                  className="tw:size-4 tw:transition-transform tw:duration-200 tw:group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <a href="#como-funciona" className={BTN_SECONDARY}>
                Ver cómo funciona
                <ChevronDown className="tw:size-4" aria-hidden="true" />
              </a>
            </m.div>

            <m.dl
              variants={item}
              className="bs-hero-metrics"
              aria-label="BuildSafe en números"
            >
              {METRICS.map((metric) => (
                <div key={metric.label} className="bs-hero-metric">
                  <dt>{metric.value}</dt>
                  <dd>{metric.label}</dd>
                </div>
              ))}
            </m.dl>
          </m.div>

          {/* Núcleo isométrico interactivo */}
          <m.div
            variants={visual}
            initial={sinMovimiento ? false : 'hidden'}
            animate="show"
            className="tw:relative tw:z-10 tw:w-full"
          >
            <CoreVisual />
          </m.div>
        </div>
      </div>
    </section>
  )
}
