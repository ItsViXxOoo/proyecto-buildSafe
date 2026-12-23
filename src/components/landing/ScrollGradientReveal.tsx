import { useEffect, useRef, type CSSProperties } from 'react'
import './scroll-gradient-reveal.css'

type RGB = [number, number, number]

export type ScrollGradientRevealProps = {
  /** Color de fondo antes de revelar el gradiente (debe empalmar con la sección anterior). */
  beforeColor?: string
  /** Colores del gradiente que sube con el scroll (de claro a profundo). */
  gradient?: string[]
  /** Color final, cuando el revelado cubre toda la pantalla. */
  afterColor?: string
  /** Duración del efecto medida en pantallas de scroll. */
  scrollLength?: number
  waveHeight?: number
  waveWidth?: number
  wavePosition?: number
  softness?: number
  grain?: number
  /** Suavizado del progreso (0 = instantáneo, 1 = muy suave). */
  smoothness?: number
  beforeText?: string
  beforeSubtext?: string
  afterText?: string
  afterSubtext?: string
  titleSize?: string
  subtitleSize?: string
  className?: string
}

type SgrVars = CSSProperties & {
  '--sgr-len': number
  '--sgr-p': number
  '--sgr-before': string
  '--sgr-after': string
  '--sgr-grad-a': string
  '--sgr-grad-b': string
  '--sgr-grad-c': string
}

const VERTEX_SRC = `
attribute vec2 aPos;
varying vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const FRAGMENT_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;

uniform float uProgress;
uniform vec3 uBefore;
uniform vec3 uGradA;
uniform vec3 uGradB;
uniform vec3 uGradC;
uniform vec3 uAfter;
uniform float uWaveHeight;
uniform float uWaveWidth;
uniform float uWavePosition;
uniform float uSoftness;
uniform float uGrain;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = vUv;
  float t = clamp(uProgress, 0.0, 1.0);

  // Colina que sube desde abajo: dos ondas suaves sumadas.
  float wave =
    uWavePosition +
    uWaveHeight * sin(uv.x * uWaveWidth * 6.28318 + 0.7) +
    uWaveHeight * 0.38 * sin(uv.x * uWaveWidth * 2.0 * 6.28318 - 1.1);

  float edge = mix(-0.32, 1.32, t) + wave;
  float soft = max(uSoftness, 0.001);
  float dark = 1.0 - smoothstep(edge - soft, edge + soft, uv.y);

  // Dentro de la zona oscura, el color va de azul a azul profundo según la profundidad.
  float depth = clamp((edge - uv.y) / 0.62, 0.0, 1.0);
  vec3 grad = mix(uGradA, uGradB, smoothstep(0.0, 0.55, depth));
  grad = mix(grad, uGradC, smoothstep(0.45, 1.0, depth));

  vec3 color = mix(uBefore, grad, dark);
  color = mix(color, uAfter, smoothstep(0.78, 1.0, t));

  // Grano estático (no requiere animación continua).
  float g = hash(gl_FragCoord.xy) - 0.5;
  color += g * uGrain * dark * (1.0 - smoothstep(0.88, 1.0, t));

  gl_FragColor = vec4(color, 1.0);
}
`

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function hexToRgb(hex: string): RGB {
  const clean = hex.trim().replace('#', '')
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return [r / 255, g / 255, b / 255]
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if ([r, g, b].every((n) => Number.isFinite(n))) {
      return [r / 255, g / 255, b / 255]
    }
  }
  return [0, 0, 0]
}

/**
 * Revelado de gradiente dirigido por scroll. Usa un canvas sticky con WebGL
 * (shader de "colina que sube") y cae a un fade CSS si WebGL no está
 * disponible o si el usuario prefiere movimiento reducido.
 */
export function ScrollGradientReveal({
  beforeColor = '#faf8ff',
  gradient = ['#2563eb', '#1e3a8a', '#020617'],
  afterColor = '#020617',
  scrollLength = 2,
  waveHeight = 0.14,
  waveWidth = 1.1,
  wavePosition = 0,
  softness = 0.09,
  grain = 0.035,
  smoothness = 0.14,
  beforeText = '',
  beforeSubtext = '',
  afterText = '',
  afterSubtext = '',
  titleSize = 'clamp(1.9rem, 4.8vw, 3.6rem)',
  subtitleSize = 'clamp(1rem, 2vw, 1.3rem)',
  className,
}: ScrollGradientRevealProps) {
  const rootRef = useRef<HTMLElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gradA = gradient[0] ?? '#2563eb'
  const gradB = gradient[1] ?? gradient[0] ?? '#1e3a8a'
  const gradC = gradient[2] ?? gradient[1] ?? gradient[0] ?? '#020617'

  useEffect(() => {
    const root = rootRef.current
    const sticky = stickyRef.current
    const canvas = canvasRef.current
    if (!root || !sticky || !canvas) return
    const rootEl: HTMLElement = root
    const stickyEl: HTMLDivElement = sticky
    const canvasEl: HTMLCanvasElement = canvas

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const reduce = reduceQuery.matches
    let disposed = false
    let inView = true
    let raf = 0
    let current = 0
    let target = 0
    let lastTime = 0

    let gl: WebGLRenderingContext | null = null
    let glProgram: WebGLProgram | null = null
    let glBuffer: WebGLBuffer | null = null
    let uniforms: Record<string, WebGLUniformLocation | null> = {}

    function teardownGL() {
      if (!gl) return
      if (glProgram) gl.deleteProgram(glProgram)
      if (glBuffer) gl.deleteBuffer(glBuffer)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      gl = null
      glProgram = null
      glBuffer = null
      uniforms = {}
    }

    function compile(type: number, src: string): WebGLShader | null {
      if (!gl) return null
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader)
        return null
      }
      return shader
    }

    function initGL(): boolean {
      if (reduce) return false
      let ctx: WebGLRenderingContext | null = null
      try {
        ctx = canvasEl.getContext('webgl', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'low-power',
        })
      } catch {
        ctx = null
      }
      if (!ctx) return false
      gl = ctx

      const vs = compile(gl.VERTEX_SHADER, VERTEX_SRC)
      const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC)
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs)
        if (fs) gl.deleteShader(fs)
        teardownGL()
        return false
      }

      const program = gl.createProgram()
      if (!program) {
        gl.deleteShader(vs)
        gl.deleteShader(fs)
        teardownGL()
        return false
      }
      gl.attachShader(program, vs)
      gl.attachShader(program, fs)
      gl.linkProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program)
        teardownGL()
        return false
      }
      glProgram = program
      gl.useProgram(program)

      const buffer = gl.createBuffer()
      if (!buffer) {
        teardownGL()
        return false
      }
      glBuffer = buffer
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      )

      const posLoc = gl.getAttribLocation(program, 'aPos')
      if (posLoc < 0) {
        teardownGL()
        return false
      }
      gl.enableVertexAttribArray(posLoc)
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

      const names = [
        'uProgress',
        'uBefore',
        'uGradA',
        'uGradB',
        'uGradC',
        'uAfter',
        'uWaveHeight',
        'uWaveWidth',
        'uWavePosition',
        'uSoftness',
        'uGrain',
      ]
      uniforms = {}
      for (const name of names) {
        uniforms[name] = gl.getUniformLocation(program, name)
      }

      const before = hexToRgb(beforeColor)
      const a = hexToRgb(gradA)
      const b = hexToRgb(gradB)
      const c = hexToRgb(gradC)
      const after = hexToRgb(afterColor)
      gl.uniform3f(uniforms.uBefore ?? null, before[0], before[1], before[2])
      gl.uniform3f(uniforms.uGradA ?? null, a[0], a[1], a[2])
      gl.uniform3f(uniforms.uGradB ?? null, b[0], b[1], b[2])
      gl.uniform3f(uniforms.uGradC ?? null, c[0], c[1], c[2])
      gl.uniform3f(uniforms.uAfter ?? null, after[0], after[1], after[2])
      gl.uniform1f(uniforms.uWaveHeight ?? null, waveHeight)
      gl.uniform1f(uniforms.uWaveWidth ?? null, waveWidth)
      gl.uniform1f(uniforms.uWavePosition ?? null, wavePosition)
      gl.uniform1f(uniforms.uSoftness ?? null, softness)
      gl.uniform1f(uniforms.uGrain ?? null, grain)

      return true
    }

    function resizeCanvas(): void {
      if (!gl) return
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const width = Math.max(1, Math.round(stickyEl.clientWidth * dpr))
      const height = Math.max(1, Math.round(stickyEl.clientHeight * dpr))
      if (canvasEl.width !== width || canvasEl.height !== height) {
        canvasEl.width = width
        canvasEl.height = height
        gl.viewport(0, 0, width, height)
      }
    }

    function drawGL(progress: number): void {
      if (!gl || !glProgram) return
      resizeCanvas()
      gl.useProgram(glProgram)
      gl.uniform1f(uniforms.uProgress ?? null, progress)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    function apply(progress: number): void {
      rootEl.style.setProperty('--sgr-p', progress.toFixed(4))
      if (gl && glProgram) drawGL(progress)
    }

    function computeTarget(): void {
      const rect = rootEl.getBoundingClientRect()
      const viewport = stickyEl.clientHeight || window.innerHeight
      const total = rect.height - viewport
      const raw = total > 0 ? -rect.top / total : 0
      target = clamp01(raw)
    }

    function tick(now: number): void {
      raf = 0
      if (disposed) return
      const dt = lastTime ? Math.min(now - lastTime, 64) : 16.67
      lastTime = now

      if (reduce) {
        current = target
      } else {
        const factor = 1 - Math.pow(1 - Math.min(1, Math.max(0.02, smoothness)), dt / 16.67)
        current += (target - current) * factor
        if (Math.abs(target - current) < 0.0004) current = target
      }

      apply(current)

      if (inView && current !== target) {
        raf = requestAnimationFrame(tick)
      } else {
        lastTime = 0
      }
    }

    function schedule(): void {
      if (raf || disposed) return
      lastTime = 0
      raf = requestAnimationFrame(tick)
    }

    function onScroll(): void {
      computeTarget()
      if (!inView) {
        current = target
        rootEl.style.setProperty('--sgr-p', target.toFixed(4))
        return
      }
      schedule()
    }

    function onResize(): void {
      computeTarget()
      if (gl) drawGL(current)
      if (inView) schedule()
    }

    const webglOk = initGL()
    rootEl.dataset.render = webglOk ? 'webgl' : 'fallback'

    computeTarget()
    current = target
    apply(current)

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting)
        if (inView) {
          computeTarget()
          schedule()
        }
      },
      { rootMargin: '10% 0px' },
    )
    io.observe(rootEl)

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        if (gl) drawGL(current)
      })
      resizeObserver.observe(stickyEl)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      io.disconnect()
      resizeObserver?.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      teardownGL()
    }
  }, [
    beforeColor,
    gradA,
    gradB,
    gradC,
    afterColor,
    waveHeight,
    waveWidth,
    wavePosition,
    softness,
    grain,
    smoothness,
  ])

  const style = {
    '--sgr-len': scrollLength,
    '--sgr-p': 0,
    '--sgr-before': beforeColor,
    '--sgr-after': afterColor,
    '--sgr-grad-a': gradA,
    '--sgr-grad-b': gradB,
    '--sgr-grad-c': gradC,
  } as SgrVars

  const textStyle = {
    '--sgr-title-size': titleSize,
    '--sgr-sub-size': subtitleSize,
  } as CSSProperties

  return (
    <section
      ref={rootRef}
      className={`sgr${className ? ` ${className}` : ''}`}
      style={style}
      aria-label="De las piezas sueltas a la compatibilidad"
    >
      <div ref={stickyRef} className="sgr__sticky">
        <canvas ref={canvasRef} className="sgr__canvas" aria-hidden="true" />
        <div className="sgr__fallback" aria-hidden="true" />
        <div className="sgr__content" style={textStyle}>
          <div className="sgr__text sgr__text--before">
            {beforeText && <p className="sgr__title">{beforeText}</p>}
            {beforeSubtext && <p className="sgr__sub">{beforeSubtext}</p>}
          </div>
          <div className="sgr__text sgr__text--after">
            {afterText && <p className="sgr__title">{afterText}</p>}
            {afterSubtext && <p className="sgr__sub">{afterSubtext}</p>}
          </div>
        </div>
      </div>
    </section>
  )
}
