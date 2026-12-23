import { m, useReducedMotion } from 'motion/react'
import {
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { HERO_STAGES } from './stages'

/** Placa isométrica redondeada centrada en (250, 288) dentro del viewBox. */
const PLATE_PATH =
  'M250 221 Q256 221 263 224 L414 279 Q421 282 421 288 Q421 294 414 297 L263 353 Q250 358 237 353 L86 297 Q79 294 79 288 Q79 282 86 279 L237 224 Q244 221 250 221 Z'

const ORBIT_OUTER =
  'M22 300 a228 112 0 1 0 456 0 a228 112 0 1 0 -456 0'
const ORBIT_INNER =
  'M60 300 a190 86 0 1 0 380 0 a190 86 0 1 0 -380 0'

const LAST = HERO_STAGES.length - 1

export function CoreVisual() {
  const reduce = useReducedMotion() === true
  const shellRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const lastTouchRef = useRef(0)
  // Arranca en Resultado (la placa principal, arriba de todo).
  const [active, setActive] = useState(LAST)
  const [exploded, setExploded] = useState(false)

  const spacing = exploded ? 80 : 32
  const groundOffset = exploded ? 96 : 0
  const stage = HERO_STAGES[active]
  const StageIcon = stage.icon
  // En la pila compacta la placa de arriba tapa a las de abajo; en la vista
  // explotada invertimos el orden de pintado para que las placas inferiores
  // queden adelante y sus números siempre se vean.
  const plateOrder = exploded
    ? HERO_STAGES.map((_, i) => LAST - i)
    : HERO_STAGES.map((_, i) => i)

  function selectStage(index: number) {
    setActive(index)
    setExploded(true)
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') lastTouchRef.current = Date.now()
  }

  function handlePointerEnter(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    // Evita que los eventos de mouse "compatibilidad" que algunos navegadores
    // emiten después de un tap desarmen la explosión recién abierta.
    if (Date.now() - lastTouchRef.current < 800) return
    setExploded(true)
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    if (Date.now() - lastTouchRef.current < 800) return
    const shell = shellRef.current
    if (!shell) return
    const rect = shell.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    shell.style.setProperty('--mx', `${x.toFixed(1)}px`)
    shell.style.setProperty('--my', `${y.toFixed(1)}px`)

    if (reduce || !tiltRef.current) return
    const nx = Math.max(-1, Math.min(1, (x / rect.width - 0.5) * 2))
    const ny = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2))
    tiltRef.current.style.setProperty('--ry', `${(nx * 5).toFixed(2)}deg`)
    tiltRef.current.style.setProperty('--rx', `${(-ny * 4).toFixed(2)}deg`)
  }

  function handlePointerLeave(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    const shell = shellRef.current
    if (!shell) return
    shell.style.removeProperty('--mx')
    shell.style.removeProperty('--my')
    tiltRef.current?.style.removeProperty('--rx')
    tiltRef.current?.style.removeProperty('--ry')
    if (!shell.contains(document.activeElement)) setExploded(false)
  }

  function handleBlur(e: ReactFocusEvent<HTMLDivElement>) {
    const next = e.relatedTarget as Node | null
    if (!e.currentTarget.contains(next)) {
      tiltRef.current?.style.removeProperty('--rx')
      tiltRef.current?.style.removeProperty('--ry')
      setExploded(false)
    }
  }

  return (
    <div
      ref={shellRef}
      className="bs-core"
      data-exploded={exploded ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onBlur={handleBlur}
    >
      <div className="bs-core-spotlight" aria-hidden="true" />

      <div className="bs-core-stage">
        <div ref={tiltRef} className="bs-core-tilt">
          <button
            type="button"
            className="bs-core-stack"
            onClick={() => setExploded((v) => !v)}
            aria-expanded={exploded}
            aria-label={
              exploded
                ? 'Compactar el núcleo de las 5 etapas'
                : 'Explorar el núcleo de las 5 etapas del Modo Rápido'
            }
          >
            <svg
              className="bs-core-svg"
              viewBox="0 0 520 600"
              role="img"
              aria-label="Núcleo isométrico de BuildSafe con las cinco etapas del Modo Rápido: presupuesto, uso, monitor, extras y resultado."
            >
              <defs>
                <linearGradient id="bsPlateLight" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="55%" stopColor="#eff6ff" />
                  <stop offset="100%" stopColor="#dbeafe" />
                </linearGradient>
                <linearGradient id="bsPlateSide" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#bfdbfe" />
                  <stop offset="100%" stopColor="#93c5fd" />
                </linearGradient>
                <linearGradient id="bsPlateActive" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#60a5fa" />
                  <stop offset="50%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#1d4ed8" />
                </linearGradient>
                <linearGradient id="bsPlateActiveSide" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1e40af" />
                  <stop offset="100%" stopColor="#172554" />
                </linearGradient>
                <radialGradient id="bsPlateHalo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="bsGround" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Órbitas y partículas */}
              <g className="bs-core-orbits" aria-hidden="true">
                <ellipse
                  cx="250"
                  cy="300"
                  rx="228"
                  ry="112"
                  fill="none"
                  stroke="#bfdbfe"
                  strokeWidth="1"
                  strokeDasharray="3 9"
                />
                <ellipse
                  cx="250"
                  cy="300"
                  rx="190"
                  ry="86"
                  fill="none"
                  stroke="#dbeafe"
                  strokeWidth="1"
                />
                {!reduce && (
                  <>
                    <circle className="bs-orbit-dot" r="4" fill="#2563eb">
                      <animateMotion
                        dur="22s"
                        repeatCount="indefinite"
                        path={ORBIT_OUTER}
                      />
                    </circle>
                    <circle className="bs-orbit-dot" r="2.6" fill="#93c5fd">
                      <animateMotion
                        dur="22s"
                        begin="-11s"
                        repeatCount="indefinite"
                        path={ORBIT_OUTER}
                      />
                    </circle>
                    <circle className="bs-orbit-dot" r="3" fill="#60a5fa">
                      <animateMotion
                        dur="16s"
                        begin="-5s"
                        repeatCount="indefinite"
                        path={ORBIT_INNER}
                      />
                    </circle>
                  </>
                )}
              </g>

              {/* Sombra en el piso */}
              <g
                className="bs-core-ground"
                style={{ transform: `translateY(${groundOffset}px)` }}
                aria-hidden="true"
              >
                <ellipse cx="250" cy="426" rx="176" ry="30" fill="url(#bsGround)" />
              </g>

              {/* Eje central punteado */}
              <line
                x1="250"
                y1={exploded ? 66 : 176}
                x2="250"
                y2={exploded ? 528 : 420}
                stroke="#93c5fd"
                strokeWidth="1.5"
                strokeDasharray="2 8"
                strokeLinecap="round"
                className="bs-core-spine"
                aria-hidden="true"
              />

              {/* Placas: de abajo (Presupuesto) hacia arriba (Resultado) */}
              {plateOrder.map((i) => {
                const item = HERO_STAGES[i]
                const isActive = i === active
                const dy = (2 - i) * spacing - (exploded && isActive ? 10 : 0)
                return (
                  <g
                    key={item.id}
                    className={`bs-plate${isActive ? ' is-active' : ''}`}
                    style={{ transform: `translateY(${dy}px)` }}
                  >
                    <ellipse
                      className="bs-plate-halo"
                      cx="250"
                      cy="332"
                      rx="176"
                      ry="56"
                      fill="url(#bsPlateHalo)"
                    />
                    <path
                      d={PLATE_PATH}
                      transform="translate(0 18)"
                      fill={
                        isActive
                          ? 'url(#bsPlateActiveSide)'
                          : 'url(#bsPlateSide)'
                      }
                    />
                    <path
                      d={PLATE_PATH}
                      fill={
                        isActive ? 'url(#bsPlateActive)' : 'url(#bsPlateLight)'
                      }
                      stroke={
                        isActive
                          ? 'rgba(255, 255, 255, 0.55)'
                          : 'rgba(147, 197, 253, 0.85)'
                      }
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="250"
                      cy="289"
                      r="19"
                      fill={
                        isActive
                          ? 'rgba(255, 255, 255, 0.18)'
                          : 'rgba(37, 99, 235, 0.08)'
                      }
                      stroke={
                        isActive
                          ? 'rgba(255, 255, 255, 0.45)'
                          : 'rgba(37, 99, 235, 0.22)'
                      }
                    />
                    <text
                      x="250"
                      y="295"
                      textAnchor="middle"
                      className="bs-plate-number"
                      fill={isActive ? '#ffffff' : '#1d4ed8'}
                    >
                      {item.step}
                    </text>
                  </g>
                )
              })}
            </svg>
          </button>
        </div>

        <div className="bs-core-card-wrap" aria-live="polite" aria-atomic="true">
          <m.div
            key={stage.id}
            className="bs-core-card"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: 'easeOut' }}
          >
            <div className="bs-core-card-top">
              <span className="bs-core-card-icon">
                <StageIcon aria-hidden="true" />
              </span>
              <span className="bs-core-card-step">
                Paso {stage.step} de 0{HERO_STAGES.length}
              </span>
            </div>
            <h3 className="bs-core-card-title">{stage.title}</h3>
            <p className="bs-core-card-text">{stage.description}</p>
            <span className="bs-core-card-chip">{stage.chip}</span>
          </m.div>
        </div>
      </div>

      <div
        className="bs-core-steps"
        role="group"
        aria-label="Etapas del Modo Rápido"
      >
        {HERO_STAGES.map((item, i) => {
          const Icon = item.icon
          const isActive = i === active
          return (
            <button
              key={item.id}
              type="button"
              className={`bs-core-step${isActive ? ' is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => selectStage(i)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') selectStage(i)
              }}
              onFocus={() => selectStage(i)}
            >
              <Icon aria-hidden="true" />
              <span>{item.title}</span>
            </button>
          )
        })}
      </div>

      <p className="bs-core-hint">
        Pasá el cursor o tocá el núcleo para ver cómo se arma tu PC en 5 etapas.
      </p>
    </div>
  )
}
