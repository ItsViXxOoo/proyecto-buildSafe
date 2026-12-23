import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleX,
  CircuitBoard,
  ClipboardList,
  Cpu,
  Fan,
  Gamepad2,
  HardDrive,
  Layers,
  ListChecks,
  MemoryStick,
  Monitor,
  Power,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react'
import {
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
  type Variants,
} from 'motion/react'
import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { FaqAccordion, type FaqItem } from '../components/landing/FaqAccordion'
import { Reveal } from '../components/landing/Reveal'
import '../styles/tailwind.css'
import './home.css'

type Icono = ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>

const EASE = [0.22, 1, 0.36, 1] as const

const CONTAINER =
  'tw:mx-auto tw:w-full tw:max-w-6xl tw:px-5 tw:sm:px-6 tw:lg:px-8'

const BTN_PRIMARY =
  'tw:group tw:inline-flex tw:min-h-11 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:bg-brand-600 tw:px-6 tw:py-3 tw:text-sm tw:font-semibold tw:text-white tw:shadow-glow tw:transition-all tw:duration-200 tw:hover:-translate-y-0.5 tw:hover:bg-brand-700 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-brand-600'

const BTN_SECONDARY =
  'tw:group tw:inline-flex tw:min-h-11 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white/80 tw:px-6 tw:py-3 tw:text-sm tw:font-semibold tw:text-slate-700 tw:shadow-sm tw:transition-all tw:duration-200 tw:hover:-translate-y-0.5 tw:hover:border-brand-200 tw:hover:bg-white tw:hover:text-brand-700 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-brand-600'

const BTN_WHITE =
  'tw:group tw:inline-flex tw:min-h-11 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:bg-white tw:px-5 tw:py-3 tw:text-sm tw:font-semibold tw:text-slate-950 tw:transition-all tw:duration-200 tw:hover:-translate-y-0.5 tw:hover:bg-brand-50 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-white'

const BTN_DARK_GHOST =
  'tw:group tw:inline-flex tw:min-h-11 tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-white/15 tw:bg-white/5 tw:px-5 tw:py-3 tw:text-sm tw:font-semibold tw:text-white tw:transition-all tw:duration-200 tw:hover:-translate-y-0.5 tw:hover:border-white/30 tw:hover:bg-white/10 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-white'

const CARD_BASE =
  'tw:group tw:relative tw:flex tw:h-full tw:flex-col tw:rounded-2xl tw:border tw:border-slate-200/80 tw:bg-white tw:p-6 tw:shadow-soft tw:transition-all tw:duration-300 tw:hover:-translate-y-1 tw:hover:border-brand-200 tw:hover:shadow-card'

const STATS = [
  {
    value: '8',
    label: 'reglas de compatibilidad',
    detail: 'del socket a la potencia',
  },
  {
    value: '8',
    label: 'categorías de piezas',
    detail: 'de la CPU al gabinete',
  },
  {
    value: '2',
    label: 'modos de armado',
    detail: 'Rápido y Avanzado',
  },
  {
    value: '5',
    label: 'pasos del Modo Rápido',
    detail: 'sin conocimientos técnicos',
  },
]

const PIEZAS: { icon: Icono; categoria: string; modelo: string; detalle: string }[] = [
  {
    icon: Cpu,
    categoria: 'Procesador',
    modelo: 'Ryzen 5 5600',
    detalle: '6 núcleos · 12 hilos',
  },
  {
    icon: Gamepad2,
    categoria: 'Placa de video',
    modelo: 'GeForce RTX 3060',
    detalle: '12 GB de memoria',
  },
  {
    icon: MemoryStick,
    categoria: 'Memoria RAM',
    modelo: '16 GB DDR4',
    detalle: '2 × 8 GB · 3200 MHz',
  },
  {
    icon: HardDrive,
    categoria: 'Almacenamiento',
    modelo: 'SSD NVMe 1 TB',
    detalle: 'Carga rápida del sistema',
  },
  {
    icon: Power,
    categoria: 'Fuente',
    modelo: '650 W 80+ Bronze',
    detalle: 'Con certificación real',
  },
]

const BENEFICIOS: {
  icon: Icono
  titulo: string
  descripcion: string
  wide?: boolean
  bullets?: string[]
  link?: { href: string; label: string }
}[] = [
  {
    icon: ShieldCheck,
    titulo: 'Compatibilidad verificada',
    descripcion:
      'El motor revisa 8 reglas entre las piezas: que el socket coincida, que la RAM sea del tipo correcto, que la placa de video entre en el gabinete y que la fuente alcance.',
    wide: true,
    bullets: [
      'Socket de CPU ↔ placa madre',
      'Tipo de RAM ↔ placa madre',
      'Largo de GPU y altura del cooler ↔ gabinete',
      'Potencia de la fuente ↔ consumo de la PC',
    ],
    link: { href: '#compatibilidad', label: 'Ver las 8 reglas' },
  },
  {
    icon: Wallet,
    titulo: 'Presupuesto bien repartido',
    descripcion:
      'Según para qué la uses, definimos cuánto destinar a procesador, placa de video, memoria y disco. Si el monto no alcanza, te mostramos qué ajustar.',
  },
  {
    icon: BookOpen,
    titulo: 'Cada elección, explicada',
    descripcion:
      'No te dejamos con una lista de modelos: te contamos por qué elegimos cada pieza, en palabras simples, para que sepas qué estás comprando.',
  },
  {
    icon: Save,
    titulo: 'Guardá tu PC y volvé después',
    descripcion:
      'Con tu cuenta podés guardar configuraciones en tu perfil, retomarlas cuando quieras y decidir si las hacés públicas o las mantenés privadas.',
  },
  {
    icon: SlidersHorizontal,
    titulo: 'Dos formas de armarla',
    descripcion:
      'Con el Modo Rápido respondés unas preguntas y listo. Con el Modo Avanzado elegís pieza por pieza y ves la compatibilidad al instante.',
  },
]

const MODOS: {
  id: string
  icon: Icono
  titulo: string
  descripcion: string
  caracteristicas: string[]
  cta: string
  ruta: string
  recomendado: boolean
}[] = [
  {
    id: 'rapido',
    icon: Zap,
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
    icon: Wrench,
    titulo: 'Modo Avanzado',
    descripcion:
      'Para vos si ya sabés qué querés. Elegí cada pieza y revisá la compatibilidad mientras armás la PC, con avisos apenas algo no encaja.',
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

const PASOS: { icon: Icono; titulo: string; descripcion: string }[] = [
  {
    icon: ClipboardList,
    titulo: 'Contanos qué necesitás',
    descripcion:
      'Respondé tres preguntas simples: presupuesto, para qué la vas a usar y qué monitor tenés. Nada de especificaciones técnicas.',
  },
  {
    icon: Sparkles,
    titulo: 'Elegimos y explicamos las piezas',
    descripcion:
      'Buscamos la mejor combinación para tu bolsillo y te mostramos el motivo de cada elección, pieza por pieza y en lenguaje claro.',
  },
  {
    icon: ListChecks,
    titulo: 'Revisá, ajustá y guardá',
    descripcion:
      'Te avisamos si algo no encaja. Podés cambiar piezas, guardar tu PC en tu perfil o volver a empezar cuando quieras.',
  },
]

const REGLAS: { icon: Icono; titulo: string; descripcion: string }[] = [
  {
    icon: Cpu,
    titulo: 'Socket CPU ↔ placa madre',
    descripcion:
      'El procesador y la placa madre tienen que usar el mismo socket.',
  },
  {
    icon: MemoryStick,
    titulo: 'Tipo de RAM ↔ placa madre',
    descripcion:
      'La memoria tiene que ser del tipo que soporta la placa: DDR4 o DDR5.',
  },
  {
    icon: CircuitBoard,
    titulo: 'Formato placa ↔ gabinete',
    descripcion:
      'La placa madre tiene que entrar en el formato que admite el gabinete.',
  },
  {
    icon: Gamepad2,
    titulo: 'Largo de la GPU ↔ gabinete',
    descripcion:
      'Comparamos el largo de la placa de video con el espacio máximo del gabinete.',
  },
  {
    icon: Fan,
    titulo: 'Altura del cooler ↔ gabinete',
    descripcion:
      'El disipador no puede superar la altura máxima que permite el gabinete.',
  },
  {
    icon: Power,
    titulo: 'Potencia de la fuente',
    descripcion:
      'La fuente tiene que cubrir el consumo estimado de la PC: TDP + 30%.',
  },
  {
    icon: Layers,
    titulo: 'Módulos de RAM ↔ ranuras',
    descripcion:
      'La cantidad de módulos no puede superar los zócalos disponibles en la placa.',
  },
  {
    icon: Wrench,
    titulo: 'Socket del cooler ↔ CPU',
    descripcion:
      'El sistema de refrigeración tiene que declarar compatibilidad con el socket del procesador.',
  },
]

const PASOS_RAPIDO: { icon: Icono; titulo: string; descripcion: string }[] = [
  {
    icon: Wallet,
    titulo: 'Presupuesto',
    descripcion:
      'Elegís cuánto querés gastar: de US$ 300 a US$ 5.000, solo por la torre.',
  },
  {
    icon: Gamepad2,
    titulo: 'Uso',
    descripcion:
      'Gaming, trabajo y estudio, edición de video o streaming.',
  },
  {
    icon: Monitor,
    titulo: 'Monitor',
    descripcion:
      'Full HD, 2K o 4K: nos dice cuánta potencia necesita tu PC.',
  },
  {
    icon: SlidersHorizontal,
    titulo: 'Extras',
    descripcion:
      'RGB, WiFi, overclock y si preferís velocidad, equilibrio o silencio.',
  },
  {
    icon: CheckCircle2,
    titulo: 'Resultado',
    descripcion:
      'Ves tu PC recomendada, con el porqué de cada pieza y el precio total.',
  },
]

const FAQS: FaqItem[] = [
  {
    question: '¿BuildSafe es gratis?',
    answer:
      'Sí. Podés armar tu PC, revisar la compatibilidad de las piezas y ver las recomendaciones sin costo. Crear una cuenta te permite además guardar tus configuraciones en tu perfil.',
  },
  {
    question: '¿Necesito saber de tecnología?',
    answer:
      'No. En el Modo Rápido te hacemos preguntas simples sobre presupuesto, uso y monitor. Nosotros elegimos las piezas y te explicamos cada elección con palabras claras.',
  },
  {
    question: '¿Puedo cambiar las piezas que me recomienda?',
    answer:
      'Sí. En el Modo Rápido podés ajustar cualquier pieza de la configuración y en el Modo Avanzado elegís cada componente pieza por pieza, viendo en todo momento la compatibilidad.',
  },
  {
    question: '¿Qué pasa si dos piezas no son compatibles?',
    answer:
      'BuildSafe lo detecta antes de que compres. Te avisa qué regla no se cumple y qué componente revisar. En el Modo Avanzado, además, te muestra qué opciones encajan con lo que ya elegiste.',
  },
  {
    question: '¿De dónde salen los precios?',
    answer:
      'Los precios son de referencia del catálogo de componentes cargado en la plataforma y se muestran en dólares (US$). En el Modo Rápido el presupuesto corresponde solo a la torre: monitor, teclado, mouse y sistema operativo van aparte.',
  },
  {
    question: '¿Puedo guardar mi PC y volver después?',
    answer:
      'Sí. Con tu cuenta podés guardar tus configuraciones en tu perfil, retomarlas cuando quieras y elegir si querés hacerlas públicas o mantenerlas privadas.',
  },
  {
    question: '¿Sirve si la voy a usar para trabajar o estudiar?',
    answer:
      'Sí. Si elegís Trabajo y estudio, el recomendador prioriza lo necesario para navegar, usar planillas, documentos y videollamadas, sin gastar de más en una placa de video dedicada.',
  },
  {
    question: '¿Qué secciones están disponibles hoy?',
    answer:
      'Hoy podés usar el PC Builder completo (Modo Rápido y Modo Avanzado) y guardar tus builds. Montajes, Guías, Comparador y Simulador están en desarrollo y se van a habilitar más adelante.',
  },
]

function SectionHeader({
  eyebrow,
  title,
  lead,
  dark = false,
  align = 'center',
}: {
  eyebrow: string
  title: string
  lead?: string
  dark?: boolean
  align?: 'center' | 'left'
}) {
  return (
    <div
      className={
        align === 'center'
          ? 'tw:mx-auto tw:max-w-2xl tw:text-center'
          : 'tw:max-w-2xl'
      }
    >
      <span
        className={`tw:inline-flex tw:items-center tw:gap-2 tw:rounded-full tw:px-3 tw:py-1 tw:text-xs tw:font-semibold tw:uppercase tw:tracking-[0.12em] ${
          dark
            ? 'tw:bg-white/5 tw:text-brand-300 tw:ring-1 tw:ring-white/10'
            : 'tw:bg-brand-50 tw:text-brand-700 tw:ring-1 tw:ring-brand-100'
        }`}
      >
        {eyebrow}
      </span>
      <h2
        className={`tw:mt-4 tw:text-balance tw:text-[clamp(1.85rem,3.4vw,2.65rem)] tw:font-semibold tw:leading-[1.12] tw:tracking-[-0.03em] ${
          dark ? 'tw:text-white' : 'tw:text-slate-950'
        }`}
      >
        {title}
      </h2>
      {lead && (
        <p
          className={`tw:mt-4 tw:text-pretty tw:text-base tw:leading-relaxed tw:sm:text-lg ${
            dark ? 'tw:text-slate-400' : 'tw:text-slate-600'
          }`}
        >
          {lead}
        </p>
      )}
    </div>
  )
}

export function HomePage() {
  const reduce = useReducedMotion()
  const sinMovimiento = reduce === true

  const heroContainer: Variants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: sinMovimiento ? 0 : 0.09,
        delayChildren: 0.05,
      },
    },
  }

  const heroItem: Variants = {
    hidden: sinMovimiento ? { opacity: 1 } : { opacity: 0, y: 16 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: sinMovimiento ? 0 : 0.55, ease: EASE },
    },
  }

  const listContainer: Variants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: sinMovimiento ? 0 : 0.07,
        delayChildren: sinMovimiento ? 0 : 0.3,
      },
    },
  }

  const listItem: Variants = {
    hidden: sinMovimiento ? { opacity: 1 } : { opacity: 0, x: -8 },
    show: {
      opacity: 1,
      x: 0,
      transition: { duration: sinMovimiento ? 0 : 0.4, ease: 'easeOut' },
    },
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="home tw:bg-[#faf8ff] tw:text-slate-900 tw:antialiased">
        {/* ============================== HERO ============================== */}
        <section className="tw:relative tw:overflow-hidden">
          <div aria-hidden="true" className="tw:pointer-events-none tw:absolute tw:inset-0">
            <div className="home-grid-bg tw:absolute tw:inset-0" />
            <div className="home-glow-blue tw:absolute tw:-top-44 tw:left-1/2 tw:h-[540px] tw:w-[860px] tw:-translate-x-1/2" />
            <div className="home-glow-violet tw:absolute tw:-right-40 tw:top-8 tw:h-[420px] tw:w-[420px]" />
          </div>

          <div
            className={`${CONTAINER} tw:relative tw:pb-20 tw:pt-12 tw:sm:pt-16 tw:lg:pb-28 tw:lg:pt-24`}
          >
            <div className="tw:grid tw:items-center tw:gap-14 tw:lg:grid-cols-[1.04fr_0.96fr] tw:lg:gap-12 tw:xl:gap-16">
              {/* Copy */}
              <m.div
                variants={heroContainer}
                initial={sinMovimiento ? false : 'hidden'}
                animate="show"
                className="tw:relative tw:z-10"
              >
                <m.div variants={heroItem}>
                  <span className="tw:inline-flex tw:items-center tw:gap-2 tw:rounded-full tw:border tw:border-emerald-200/80 tw:bg-white/80 tw:px-3.5 tw:py-1.5 tw:text-xs tw:font-semibold tw:text-emerald-800 tw:shadow-sm tw:backdrop-blur">
                    <span className="tw:relative tw:flex tw:size-2">
                      <span className="home-ping tw:absolute tw:inline-flex tw:h-full tw:w-full tw:rounded-full tw:bg-emerald-400" />
                      <span className="tw:relative tw:inline-flex tw:size-2 tw:rounded-full tw:bg-emerald-500" />
                    </span>
                    Te avisamos si las piezas no encajan
                  </span>
                </m.div>

                <m.h1
                  variants={heroItem}
                  className="tw:mt-5 tw:text-balance tw:text-[clamp(2.5rem,5.6vw,4.1rem)] tw:font-bold tw:leading-[1.05] tw:tracking-[-0.035em] tw:text-slate-950"
                >
                  Armá tu PC{' '}
                  <span className="home-gradient-text">sin miedo.</span>
                </m.h1>

                <m.p
                  variants={heroItem}
                  className="tw:mt-6 tw:max-w-xl tw:text-pretty tw:text-base tw:leading-relaxed tw:text-slate-600 tw:sm:text-lg"
                >
                  Contanos cuánto querés gastar y para qué la vas a usar.
                  BuildSafe elige las piezas por vos, te explica cada decisión y
                  revisa que todo sea compatible antes de comprar.
                </m.p>

                <m.div
                  variants={heroItem}
                  className="tw:mt-8 tw:flex tw:flex-col tw:gap-3 tw:sm:flex-row tw:sm:items-center"
                >
                  <Link
                    to="/builder-rapido/presupuesto"
                    className={BTN_PRIMARY}
                  >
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

                <m.ul
                  variants={heroItem}
                  className="tw:mt-7 tw:flex tw:flex-wrap tw:gap-x-5 tw:gap-y-2 tw:text-sm tw:text-slate-600"
                >
                  {[
                    'Sin conocimientos técnicos',
                    'Te explicamos cada pieza',
                    'Revisamos la compatibilidad',
                  ].map((item) => (
                    <li key={item} className="tw:flex tw:items-center tw:gap-1.5">
                      <Check
                        className="tw:size-4 tw:text-emerald-600"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </m.ul>
              </m.div>

              {/* Mockup liviano del builder */}
              <m.div
                variants={heroContainer}
                initial={sinMovimiento ? false : 'hidden'}
                animate="show"
                className="tw:relative tw:mx-auto tw:w-full tw:max-w-lg tw:lg:max-w-none"
              >
                <div
                  aria-hidden="true"
                  className="home-glow-blue tw:pointer-events-none tw:absolute tw:-inset-10 tw:scale-110"
                />

                <m.div
                  variants={heroItem}
                  className="tw:relative tw:z-10 tw:rounded-2xl tw:border tw:border-slate-200/80 tw:bg-white tw:p-4 tw:shadow-card tw:sm:p-5"
                >
                  <div className="tw:flex tw:items-center tw:justify-between tw:gap-3">
                    <div className="tw:flex tw:items-center tw:gap-3">
                      <span className="tw:flex tw:size-10 tw:flex-shrink-0 tw:items-center tw:justify-center tw:rounded-xl tw:bg-brand-600 tw:text-white tw:shadow-glow">
                        <ShieldCheck className="tw:size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="tw:text-sm tw:font-semibold tw:text-slate-950">
                          Tu PC recomendada
                        </p>
                        <p className="tw:text-xs tw:text-slate-500">
                          Gaming · Monitor Full HD
                        </p>
                      </div>
                    </div>
                    <span className="tw:flex-shrink-0 tw:rounded-full tw:bg-brand-50 tw:px-3 tw:py-1 tw:text-xs tw:font-semibold tw:text-brand-700 tw:ring-1 tw:ring-brand-100">
                      US$ 1.000
                    </span>
                  </div>

                  <m.ul
                    variants={listContainer}
                    initial={sinMovimiento ? false : 'hidden'}
                    animate="show"
                    className="tw:mt-4 tw:divide-y tw:divide-slate-100 tw:border-y tw:border-slate-100"
                  >
                    {PIEZAS.map((pieza) => {
                      const Icon = pieza.icon
                      return (
                        <m.li
                          key={pieza.categoria}
                          variants={listItem}
                          className="tw:flex tw:items-center tw:gap-3 tw:py-3"
                        >
                          <span className="tw:flex tw:size-9 tw:flex-shrink-0 tw:items-center tw:justify-center tw:rounded-lg tw:bg-slate-50 tw:text-slate-500 tw:ring-1 tw:ring-slate-200/70">
                            <Icon className="tw:size-4" aria-hidden="true" />
                          </span>
                          <div className="tw:min-w-0 tw:flex-1">
                            <p className="tw:text-[10px] tw:font-semibold tw:uppercase tw:tracking-[0.12em] tw:text-slate-400">
                              {pieza.categoria}
                            </p>
                            <p className="tw:truncate tw:text-sm tw:font-semibold tw:text-slate-900">
                              {pieza.modelo}
                            </p>
                            <p className="tw:truncate tw:text-xs tw:text-slate-500">
                              {pieza.detalle}
                            </p>
                          </div>
                          <CircleCheck
                            className="tw:size-5 tw:flex-shrink-0 tw:text-emerald-500"
                            aria-hidden="true"
                          />
                        </m.li>
                      )
                    })}
                  </m.ul>

                  <div className="tw:mt-4 tw:flex tw:items-center tw:gap-3 tw:rounded-xl tw:border tw:border-emerald-200/80 tw:bg-emerald-50 tw:px-3.5 tw:py-3">
                    <span className="tw:flex tw:size-8 tw:flex-shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:bg-emerald-500/15 tw:text-emerald-700">
                      <ShieldCheck className="tw:size-4" aria-hidden="true" />
                    </span>
                    <div className="tw:min-w-0">
                      <p className="tw:text-sm tw:font-semibold tw:text-emerald-900">
                        Piezas compatibles
                      </p>
                      <p className="tw:text-xs tw:text-emerald-700">
                        8 reglas verificadas · 0 problemas detectados
                      </p>
                    </div>
                  </div>
                </m.div>

                {/* Tarjeta flotante superior */}
                <m.div
                  variants={heroItem}
                  className="tw:absolute tw:-top-12 tw:right-1 tw:z-20 tw:sm:-right-4 tw:lg:-right-5"
                >
                  <div className="home-float tw:flex tw:items-center tw:gap-2.5 tw:rounded-xl tw:border tw:border-slate-200/80 tw:bg-white/95 tw:px-3.5 tw:py-2.5 tw:shadow-card tw:backdrop-blur">
                    <span className="tw:flex tw:size-8 tw:items-center tw:justify-center tw:rounded-full tw:bg-emerald-100 tw:text-emerald-700">
                      <CircleCheck className="tw:size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="tw:text-xs tw:font-semibold tw:text-slate-950">
                        Todo encaja
                      </p>
                      <p className="tw:text-[11px] tw:text-slate-500">
                        Sin incompatibilidades
                      </p>
                    </div>
                  </div>
                </m.div>

                {/* Tarjeta flotante inferior */}
                <m.div
                  variants={heroItem}
                  className="tw:absolute tw:-bottom-7 tw:-left-1 tw:z-20 tw:sm:-left-4 tw:lg:-left-6"
                >
                  <div className="home-float-delayed tw:flex tw:items-center tw:gap-2.5 tw:rounded-xl tw:border tw:border-slate-200/80 tw:bg-white/95 tw:px-3.5 tw:py-2.5 tw:shadow-card tw:backdrop-blur">
                    <span className="tw:flex tw:size-8 tw:items-center tw:justify-center tw:rounded-full tw:bg-brand-100 tw:text-brand-700">
                      <Zap className="tw:size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="tw:text-xs tw:font-semibold tw:text-slate-950">
                        Modo Rápido
                      </p>
                      <p className="tw:text-[11px] tw:text-slate-500">
                        Lista en menos de 1 minuto
                      </p>
                    </div>
                  </div>
                </m.div>
              </m.div>
            </div>
          </div>
        </section>

        {/* ============================== STATS ============================== */}
        <section
          aria-label="BuildSafe en números"
          className="tw:border-y tw:border-slate-200/70 tw:bg-white/70"
        >
          <div
            className={`${CONTAINER} tw:grid tw:grid-cols-2 tw:gap-x-6 tw:gap-y-8 tw:py-10 tw:lg:grid-cols-4`}
          >
            {STATS.map((stat, i) => (
              <Reveal key={stat.label} delay={i * 0.07} className="tw:flex tw:flex-col">
                <span className="tw:text-[2.1rem] tw:font-bold tw:leading-none tw:tracking-[-0.03em] tw:text-slate-950">
                  {stat.value}
                </span>
                <span className="tw:mt-2 tw:text-sm tw:font-semibold tw:text-slate-800">
                  {stat.label}
                </span>
                <span className="tw:mt-0.5 tw:text-xs tw:text-slate-500">
                  {stat.detail}
                </span>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ============================ BENEFICIOS =========================== */}
        <section id="beneficios" className="tw:py-20 tw:sm:py-24">
          <div className={CONTAINER}>
            <Reveal>
              <SectionHeader
                eyebrow="Por qué BuildSafe"
                title="Una PC pensada para vos, no una lista de piezas sueltas"
                lead="BuildSafe une recomendación, explicación y control de compatibilidad en un solo lugar. Vos contás qué necesitás; nosotros hacemos el trabajo técnico."
              />
            </Reveal>

            <div className="tw:mt-12 tw:grid tw:gap-4 tw:md:grid-cols-2 tw:lg:grid-cols-3">
              {BENEFICIOS.map((beneficio, i) => {
                const Icon = beneficio.icon
                return (
                  <Reveal
                    key={beneficio.titulo}
                    delay={(i % 3) * 0.07}
                    className={beneficio.wide ? 'tw:md:col-span-2' : undefined}
                  >
                    <article
                      className={`${CARD_BASE} ${
                        beneficio.wide
                          ? 'tw:overflow-hidden tw:border-brand-100 tw:bg-gradient-to-br tw:from-brand-50/90 tw:via-white tw:to-white'
                          : ''
                      }`}
                    >
                      {beneficio.wide && (
                        <Icon
                          className="tw:pointer-events-none tw:absolute tw:-right-6 tw:-top-6 tw:size-36 tw:text-brand-100 tw:opacity-80 tw:transition-transform tw:duration-500 tw:group-hover:-rotate-6 tw:group-hover:scale-105"
                          aria-hidden="true"
                        />
                      )}
                      <span className="tw:relative tw:flex tw:size-11 tw:items-center tw:justify-center tw:rounded-xl tw:bg-brand-50 tw:text-brand-600 tw:ring-1 tw:ring-brand-100 tw:transition-colors tw:duration-300 tw:group-hover:bg-brand-600 tw:group-hover:text-white">
                        <Icon className="tw:size-5" aria-hidden="true" />
                      </span>
                      <h3 className="tw:relative tw:mt-5 tw:text-lg tw:font-semibold tw:tracking-[-0.01em] tw:text-slate-950">
                        {beneficio.titulo}
                      </h3>
                      <p className="tw:relative tw:mt-2 tw:text-[15px] tw:leading-relaxed tw:text-slate-600">
                        {beneficio.descripcion}
                      </p>

                      {beneficio.bullets && (
                        <ul className="tw:relative tw:mt-5 tw:grid tw:gap-x-6 tw:gap-y-2 tw:sm:grid-cols-2">
                          {beneficio.bullets.map((bullet) => (
                            <li
                              key={bullet}
                              className="tw:flex tw:items-start tw:gap-2 tw:text-sm tw:text-slate-700"
                            >
                              <CircleCheck
                                className="tw:mt-0.5 tw:size-4 tw:flex-shrink-0 tw:text-emerald-500"
                                aria-hidden="true"
                              />
                              {bullet}
                            </li>
                          ))}
                        </ul>
                      )}

                      {beneficio.link && (
                        <a
                          href={beneficio.link.href}
                          className="tw:relative tw:mt-6 tw:inline-flex tw:w-fit tw:items-center tw:gap-1.5 tw:text-sm tw:font-semibold tw:text-brand-700 tw:transition-colors tw:hover:text-brand-800"
                        >
                          {beneficio.link.label}
                          <ArrowRight
                            className="tw:size-4 tw:transition-transform tw:duration-200 tw:group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </article>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </section>

        {/* ============================== MODOS ============================== */}
        <section
          id="modos"
          className="tw:border-y tw:border-slate-200/70 tw:bg-white tw:py-20 tw:sm:py-24"
        >
          <div className={CONTAINER}>
            <Reveal>
              <SectionHeader
                eyebrow="Dos caminos"
                title="Elegí cómo querés armar tu PC"
                lead="Los dos modos usan el mismo motor de compatibilidad. Cambia cuánto querés decidir vos y cuánto preferís delegarnos."
              />
            </Reveal>

            <div className="tw:mt-12 tw:grid tw:gap-5 tw:lg:grid-cols-2">
              {MODOS.map((modo, i) => {
                const Icon = modo.icon
                return (
                  <Reveal key={modo.id} delay={i * 0.08} className="tw:h-full">
                    <article
                      className={`tw:relative tw:flex tw:h-full tw:flex-col tw:rounded-3xl tw:p-6 tw:transition-all tw:duration-300 tw:sm:p-8 ${
                        modo.recomendado
                          ? 'tw:border-2 tw:border-brand-600/70 tw:bg-gradient-to-b tw:from-brand-50/80 tw:to-white tw:shadow-card'
                          : 'tw:border tw:border-slate-200/80 tw:bg-[#faf8ff] tw:hover:border-brand-200 tw:hover:shadow-card'
                      }`}
                    >
                      {modo.recomendado && (
                        <span className="tw:absolute tw:right-5 tw:top-5 tw:inline-flex tw:items-center tw:rounded-full tw:bg-brand-600 tw:px-3 tw:py-1 tw:text-[11px] tw:font-semibold tw:uppercase tw:tracking-wider tw:text-white tw:sm:right-7 tw:sm:top-7">
                          Recomendado
                        </span>
                      )}

                      <span
                        className={`tw:flex tw:size-12 tw:items-center tw:justify-center tw:rounded-2xl tw:ring-1 ${
                          modo.recomendado
                            ? 'tw:bg-brand-600 tw:text-white tw:shadow-glow tw:ring-brand-600'
                            : 'tw:bg-white tw:text-brand-700 tw:ring-slate-200'
                        }`}
                      >
                        <Icon className="tw:size-6" aria-hidden="true" />
                      </span>

                      <h3 className="tw:mt-5 tw:text-2xl tw:font-semibold tw:tracking-[-0.02em] tw:text-slate-950">
                        {modo.titulo}
                      </h3>
                      <p className="tw:mt-2 tw:text-[15px] tw:leading-relaxed tw:text-slate-600">
                        {modo.descripcion}
                      </p>

                      <ul className="tw:mt-6 tw:flex tw:flex-col tw:gap-3">
                        {modo.caracteristicas.map((caracteristica) => (
                          <li
                            key={caracteristica}
                            className="tw:flex tw:items-start tw:gap-2.5 tw:text-sm tw:text-slate-700"
                          >
                            <CircleCheck
                              className="tw:mt-0.5 tw:size-4 tw:flex-shrink-0 tw:text-emerald-500"
                              aria-hidden="true"
                            />
                            {caracteristica}
                          </li>
                        ))}
                      </ul>

                      <div className="tw:mt-auto tw:pt-8">
                        <Link
                          to={modo.ruta}
                          className={`${
                            modo.recomendado ? BTN_PRIMARY : BTN_SECONDARY
                          } tw:w-full tw:sm:w-auto`}
                        >
                          {modo.cta}
                          <ArrowRight
                            className="tw:size-4 tw:transition-transform tw:duration-200 tw:group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </article>
                  </Reveal>
                )
              })}
            </div>

            <Reveal delay={0.1}>
              <p className="tw:mt-6 tw:text-center tw:text-sm tw:text-slate-500">
                Si es tu primera PC, empezá por el Modo Rápido. Siempre podés
                pasarte al Avanzado después.
              </p>
            </Reveal>
          </div>
        </section>

        {/* =========================== CÓMO FUNCIONA ========================= */}
        <section id="como-funciona" className="tw:relative tw:py-20 tw:sm:py-24">
          <div className={CONTAINER}>
            <Reveal>
              <SectionHeader
                eyebrow="Cómo funciona"
                title="Tres pasos simples, sin jerga técnica"
                lead="No necesitás saber de tecnología. Nosotros te explicamos cada elección con palabras claras."
              />
            </Reveal>

            <div className="tw:relative tw:mt-12">
              <div
                aria-hidden="true"
                className="home-step-line tw:absolute tw:left-[18%] tw:right-[18%] tw:top-12 tw:hidden tw:h-px tw:md:block"
              />
              <div className="tw:grid tw:gap-4 tw:md:grid-cols-3 tw:md:gap-6">
                {PASOS.map((paso, i) => {
                  const Icon = paso.icon
                  return (
                    <Reveal
                      key={paso.titulo}
                      delay={i * 0.1}
                      className="tw:relative tw:h-full"
                    >
                      <article className={CARD_BASE}>
                        <div className="tw:flex tw:w-full tw:items-center tw:justify-between">
                          <span className="tw:flex tw:size-12 tw:items-center tw:justify-center tw:rounded-2xl tw:bg-brand-600 tw:text-white tw:shadow-glow">
                            <Icon className="tw:size-5" aria-hidden="true" />
                          </span>
                          <span className="tw:text-xs tw:font-semibold tw:tracking-[0.2em] tw:text-slate-400">
                            0{i + 1}
                          </span>
                        </div>
                        <h3 className="tw:mt-5 tw:text-lg tw:font-semibold tw:tracking-[-0.01em] tw:text-slate-950">
                          {paso.titulo}
                        </h3>
                        <p className="tw:mt-2 tw:text-[15px] tw:leading-relaxed tw:text-slate-600">
                          {paso.descripcion}
                        </p>
                      </article>
                    </Reveal>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* =========================== COMPATIBILIDAD ======================== */}
        <section
          id="compatibilidad"
          className="tw:relative tw:overflow-hidden tw:bg-slate-950 tw:py-20 tw:text-slate-300 tw:sm:py-24"
        >
          <div aria-hidden="true" className="tw:pointer-events-none tw:absolute tw:inset-0">
            <div className="home-grid-bg-dark tw:absolute tw:inset-0" />
            <div className="home-glow-blue tw:absolute tw:-left-32 tw:top-0 tw:h-[460px] tw:w-[560px] tw:opacity-70" />
            <div className="home-glow-cyan tw:absolute tw:-right-24 tw:bottom-0 tw:h-[380px] tw:w-[380px] tw:opacity-60" />
          </div>

          <div className={`${CONTAINER} tw:relative`}>
            <div className="tw:grid tw:gap-12 tw:lg:grid-cols-[0.92fr_1.08fr] tw:lg:items-start tw:lg:gap-14">
              <div className="tw:lg:sticky tw:lg:top-24">
                <Reveal>
                  <SectionHeader
                    dark
                    align="left"
                    eyebrow="Compatibilidad"
                    title="8 reglas que revisamos antes de que compres"
                    lead="No alcanza con que cada pieza sea buena por separado: tienen que funcionar juntas. BuildSafe compara los datos del catálogo y te avisa cuando algo no encaja."
                  />
                </Reveal>

                <Reveal delay={0.1}>
                  <div className="tw:mt-8 tw:rounded-2xl tw:border tw:border-white/10 tw:bg-white/5 tw:p-5">
                    <p className="tw:flex tw:items-center tw:gap-2 tw:text-xs tw:font-semibold tw:uppercase tw:tracking-[0.14em] tw:text-amber-300">
                      <CircleAlert className="tw:size-4" aria-hidden="true" />
                      Así se ve un aviso
                    </p>
                    <div className="tw:mt-4 tw:flex tw:items-start tw:gap-3 tw:rounded-xl tw:border tw:border-rose-400/20 tw:bg-rose-500/10 tw:p-3.5">
                      <CircleX
                        className="tw:mt-0.5 tw:size-5 tw:flex-shrink-0 tw:text-rose-300"
                        aria-hidden="true"
                      />
                      <p className="tw:text-sm tw:leading-relaxed tw:text-rose-100">
                        El socket del procesador no coincide con el de la placa
                        madre.
                      </p>
                    </div>
                    <div className="tw:mt-2.5 tw:flex tw:items-start tw:gap-3 tw:rounded-xl tw:border tw:border-emerald-400/20 tw:bg-emerald-500/10 tw:p-3.5">
                      <CircleCheck
                        className="tw:mt-0.5 tw:size-5 tw:flex-shrink-0 tw:text-emerald-300"
                        aria-hidden="true"
                      />
                      <p className="tw:text-sm tw:leading-relaxed tw:text-emerald-50">
                        En el Modo Avanzado vas viendo qué piezas sí encajan con
                        lo que ya elegiste.
                      </p>
                    </div>
                  </div>
                </Reveal>

                <Reveal delay={0.15}>
                  <div className="tw:mt-8 tw:flex tw:flex-col tw:gap-3 tw:sm:flex-row">
                    <Link to="/builder-avanzado" className={BTN_WHITE}>
                      Probar el Modo Avanzado
                      <ArrowRight
                        className="tw:size-4 tw:transition-transform tw:duration-200 tw:group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                    <a href="#preguntas-frecuentes" className={BTN_DARK_GHOST}>
                      Ver preguntas frecuentes
                    </a>
                  </div>
                </Reveal>
              </div>

              <div className="tw:grid tw:gap-3 tw:sm:grid-cols-2">
                {REGLAS.map((regla, i) => {
                  const Icon = regla.icon
                  return (
                    <Reveal
                      key={regla.titulo}
                      delay={(i % 2) * 0.05}
                      className="tw:h-full"
                    >
                      <article className="tw:flex tw:h-full tw:gap-3.5 tw:rounded-2xl tw:border tw:border-white/10 tw:bg-white/5 tw:p-4 tw:transition-colors tw:duration-300 tw:hover:border-brand-400/40 tw:hover:bg-white/[0.07]">
                        <span className="tw:flex tw:size-10 tw:flex-shrink-0 tw:items-center tw:justify-center tw:rounded-xl tw:bg-brand-500/15 tw:text-brand-300 tw:ring-1 tw:ring-brand-400/20">
                          <Icon className="tw:size-5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="tw:text-[11px] tw:font-semibold tw:tracking-[0.16em] tw:text-brand-300/80">
                            0{i + 1}
                          </p>
                          <h3 className="tw:mt-1 tw:text-[15px] tw:font-semibold tw:text-white">
                            {regla.titulo}
                          </h3>
                          <p className="tw:mt-1 tw:text-[13px] tw:leading-relaxed tw:text-slate-400">
                            {regla.descripcion}
                          </p>
                        </div>
                      </article>
                    </Reveal>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ========================= MODO RÁPIDO PREVIEW ===================== */}
        <section id="modo-rapido" className="tw:py-20 tw:sm:py-24">
          <div className={CONTAINER}>
            <Reveal>
              <SectionHeader
                eyebrow="Modo Rápido"
                title="Cinco pasos y tenés tu PC lista"
                lead="Pensado para quien no quiere perder tiempo eligiendo piezas. Vos respondés preguntas simples; BuildSafe arma la configuración completa."
              />
            </Reveal>

            <Reveal delay={0.08} className="tw:mt-12">
              <div className="tw:rounded-3xl tw:border tw:border-slate-200/80 tw:bg-white tw:p-4 tw:shadow-card tw:sm:p-6 tw:lg:p-8">
                <div className="tw:grid tw:gap-3 tw:md:grid-cols-3 tw:lg:grid-cols-5">
                  {PASOS_RAPIDO.map((paso, i) => {
                    const Icon = paso.icon
                    return (
                      <div
                        key={paso.titulo}
                        className="tw:flex tw:flex-col tw:rounded-2xl tw:border tw:border-slate-200/80 tw:bg-[#faf8ff] tw:p-4 tw:transition-colors tw:duration-300 tw:hover:border-brand-200 tw:hover:bg-white"
                      >
                        <div className="tw:flex tw:items-center tw:justify-between">
                          <span className="tw:flex tw:size-9 tw:items-center tw:justify-center tw:rounded-xl tw:bg-brand-600/10 tw:text-brand-700">
                            <Icon className="tw:size-4" aria-hidden="true" />
                          </span>
                          <span className="tw:text-[11px] tw:font-semibold tw:tracking-[0.18em] tw:text-slate-400">
                            0{i + 1}
                          </span>
                        </div>
                        <h3 className="tw:mt-4 tw:text-[15px] tw:font-semibold tw:text-slate-950">
                          {paso.titulo}
                        </h3>
                        <p className="tw:mt-1.5 tw:text-[13px] tw:leading-relaxed tw:text-slate-600">
                          {paso.descripcion}
                        </p>
                      </div>
                    )
                  })}
                </div>

                <div className="tw:mt-5 tw:flex tw:flex-col tw:gap-4 tw:border-t tw:border-slate-200/80 tw:pt-5 tw:sm:flex-row tw:sm:items-center tw:sm:justify-between">
                  <p className="tw:max-w-xl tw:text-sm tw:leading-relaxed tw:text-slate-600">
                    ¿Preferís elegir pieza por pieza? El{' '}
                    <Link
                      to="/builder-avanzado"
                      className="home-link tw:font-semibold tw:text-brand-700 tw:hover:text-brand-800"
                    >
                      Modo Avanzado
                    </Link>{' '}
                    te da control total con avisos de compatibilidad al instante.
                  </p>
                  <Link
                    to="/builder-rapido/presupuesto"
                    className={`${BTN_PRIMARY} tw:flex-shrink-0`}
                  >
                    Iniciar Modo Rápido
                    <ArrowRight
                      className="tw:size-4 tw:transition-transform tw:duration-200 tw:group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* =============================== FAQ =============================== */}
        <section
          id="preguntas-frecuentes"
          className="tw:border-t tw:border-slate-200/70 tw:bg-white tw:py-20 tw:sm:py-24"
        >
          <div
            className={`${CONTAINER} tw:grid tw:gap-10 tw:lg:grid-cols-[0.8fr_1.2fr] tw:lg:gap-14`}
          >
            <div className="tw:lg:sticky tw:lg:top-24 tw:lg:self-start">
              <Reveal>
                <SectionHeader
                  align="left"
                  eyebrow="Preguntas frecuentes"
                  title="Lo que quizás te estés preguntando"
                  lead="Si te queda alguna duda, podés escribirnos o revisar el centro de ayuda."
                />
              </Reveal>
              <Reveal delay={0.1}>
                <div className="tw:mt-7 tw:rounded-2xl tw:border tw:border-slate-200/80 tw:bg-[#faf8ff] tw:p-5">
                  <p className="tw:text-sm tw:font-semibold tw:text-slate-900">
                    ¿Preferís verlo en acción?
                  </p>
                  <p className="tw:mt-1 tw:text-sm tw:leading-relaxed tw:text-slate-600">
                    Armá una PC de prueba con el Modo Rápido. No necesitás saber
                    de tecnología.
                  </p>
                  <Link
                    to="/builder-rapido/presupuesto"
                    className="tw:mt-4 tw:inline-flex tw:items-center tw:gap-1.5 tw:text-sm tw:font-semibold tw:text-brand-700 tw:transition-colors tw:hover:text-brand-800"
                  >
                    Probar el Modo Rápido
                    <ArrowRight className="tw:size-4" aria-hidden="true" />
                  </Link>
                </div>
                <p className="tw:mt-4 tw:text-sm tw:text-slate-500">
                  ¿Necesitás ayuda con tu cuenta?{' '}
                  <Link
                    to="/centro-de-ayuda"
                    className="home-link tw:font-semibold tw:text-slate-700 tw:hover:text-brand-700"
                  >
                    Centro de ayuda
                  </Link>{' '}
                  o{' '}
                  <Link
                    to="/contacto"
                    className="home-link tw:font-semibold tw:text-slate-700 tw:hover:text-brand-700"
                  >
                    contacto
                  </Link>
                  .
                </p>
              </Reveal>
            </div>

            <Reveal delay={0.05}>
              <FaqAccordion items={FAQS} />
            </Reveal>
          </div>
        </section>

        {/* ============================ CTA FINAL ============================ */}
        <section className="tw:py-20 tw:sm:py-24">
          <div className={CONTAINER}>
            <Reveal>
              <div className="tw:relative tw:overflow-hidden tw:rounded-[2rem] tw:bg-slate-950 tw:px-6 tw:py-14 tw:text-center tw:sm:px-12 tw:sm:py-20">
                <div aria-hidden="true" className="tw:pointer-events-none tw:absolute tw:inset-0">
                  <div className="home-grid-bg-dark tw:absolute tw:inset-0" />
                  <div className="home-glow-blue tw:absolute tw:-top-40 tw:left-1/2 tw:h-[440px] tw:w-[620px] tw:-translate-x-1/2 tw:opacity-80" />
                  <div className="home-glow-violet tw:absolute tw:-bottom-32 tw:-right-20 tw:h-[360px] tw:w-[360px] tw:opacity-70" />
                </div>

                <div className="tw:relative tw:mx-auto tw:max-w-2xl">
                  <span className="tw:inline-flex tw:items-center tw:gap-2 tw:rounded-full tw:bg-white/5 tw:px-3 tw:py-1 tw:text-xs tw:font-semibold tw:uppercase tw:tracking-[0.12em] tw:text-brand-300 tw:ring-1 tw:ring-white/10">
                    Empezá hoy
                  </span>
                  <h2 className="tw:mt-5 tw:text-balance tw:text-[clamp(2rem,4vw,3rem)] tw:font-bold tw:leading-[1.08] tw:tracking-[-0.03em] tw:text-white">
                    Tu próxima PC empieza por una decisión menos.
                  </h2>
                  <p className="tw:mx-auto tw:mt-4 tw:max-w-xl tw:text-pretty tw:text-base tw:leading-relaxed tw:text-slate-300 tw:sm:text-lg">
                    Contanos tu presupuesto y para qué la vas a usar. BuildSafe
                    elige las piezas, te explica cada una y revisa que todo sea
                    compatible.
                  </p>

                  <div className="tw:mt-8 tw:flex tw:flex-col tw:items-stretch tw:justify-center tw:gap-3 tw:sm:flex-row tw:sm:items-center">
                    <Link
                      to="/builder-rapido/presupuesto"
                      className={`${BTN_PRIMARY} tw:px-7 tw:py-3.5`}
                    >
                      Armar mi PC
                      <ArrowRight
                        className="tw:size-4 tw:transition-transform tw:duration-200 tw:group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                    <Link to="/builder" className={BTN_DARK_GHOST}>
                      Ver los dos modos
                    </Link>
                  </div>

                  <ul className="tw:mt-8 tw:flex tw:flex-wrap tw:justify-center tw:gap-x-6 tw:gap-y-2 tw:text-sm tw:text-slate-300">
                    {[
                      'Sin conocimientos técnicos',
                      'Revisamos 8 reglas de compatibilidad',
                      'Podés guardar tus builds',
                    ].map((item) => (
                      <li key={item} className="tw:flex tw:items-center tw:gap-1.5">
                        <Check
                          className="tw:size-4 tw:text-emerald-400"
                          aria-hidden="true"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>

                  <p className="tw:mt-6 tw:text-sm tw:text-slate-400">
                    ¿Ya tenés cuenta?{' '}
                    <Link
                      to="/login"
                      className="home-link tw:font-semibold tw:text-white tw:hover:text-brand-200"
                    >
                      Iniciá sesión
                    </Link>
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </div>
    </LazyMotion>
  )
}
