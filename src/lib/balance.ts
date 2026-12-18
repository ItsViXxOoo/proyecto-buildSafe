// Balance CPU–GPU del montaje.
//
// Por qué no un porcentaje: el tier de CPU es una clase de rendimiento (1–5),
// no una medida continua. Convertirlo a "% de cuello de botella" daría una
// precisión falsa. Aquí solo se dice, en palabras, si el equipo está
// equilibrado y qué pieza conviene mejorar primero.
//
// El resultado depende del escenario (juegos / trabajo / mixto) porque el mismo
// desequilibrio pesa distinto en cada uso. No entra al motor de reglas, no se
// persiste y nunca bloquea guardar.
import type { Seleccion } from './compat-local'
import type { ComponenteCore } from './recomendacion-core'

export type Escenario = 'juegos' | 'trabajo' | 'mixto'

export const ESCENARIOS: readonly {
  id: Escenario
  label: string
  descripcion: string
}[] = [
  { id: 'juegos', label: 'Juegos', descripcion: 'La GPU marca el ritmo' },
  { id: 'trabajo', label: 'Trabajo', descripcion: 'La CPU es la que más aporta' },
  { id: 'mixto', label: 'Mixto', descripcion: 'Juegos y trabajo por igual' },
]

export type EstadoBalance = 'sin-datos' | 'equilibrado' | 'cpu' | 'gpu'

export interface Balance {
  estado: EstadoBalance
  /** cpuTier − gpuTier. Positivo: la GPU queda por debajo. */
  delta: number | null
  /** Posición 0–1 en la barra (0 = CPU al límite, 0.5 = centro, 1 = GPU al límite). */
  posicion: number | null
  severidad: 'ninguna' | 'media' | 'alta'
  etiqueta: string
  detalle: string
}

const DETALLE: Record<
  Escenario,
  Record<'cpu' | 'gpu' | 'equilibrado', string>
> = {
  juegos: {
    gpu: 'En juegos la GPU marca el ritmo: es la pieza que más te va a limitar.',
    cpu: 'La CPU puede frenar a la GPU en juegos con muchos hilos; conviene subirla antes que la gráfica.',
    equilibrado:
      'CPU y GPU están en niveles similares para jugar: ninguna frena claramente a la otra.',
  },
  trabajo: {
    gpu: 'La GPU está por debajo, aunque en trabajo pesa menos que la CPU: no es urgente.',
    cpu: 'En trabajo la CPU es la que más aporta: es el límite principal del equipo.',
    equilibrado:
      'CPU y GPU están en niveles similares para trabajo: el reparto es razonable.',
  },
  mixto: {
    gpu: 'La GPU queda por debajo: en juegos y render será el límite del equipo.',
    cpu: 'La CPU queda por debajo: puede frenar tanto juegos como trabajo pesado.',
    equilibrado:
      'CPU y GPU están en niveles similares: el equipo está equilibrado para uso mixto.',
  },
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function calcularBalance(sel: Seleccion, escenario: Escenario = 'mixto'): Balance {
  const cpuTier = sel.cpu?.performance_tier ?? null
  const gpuTier = sel.gpu?.performance_tier ?? null

  if (cpuTier === null || gpuTier === null) {
    return {
      estado: 'sin-datos',
      delta: null,
      posicion: null,
      severidad: 'ninguna',
      etiqueta: 'Sin datos',
      detalle: 'Elige una CPU y una GPU para ver el balance del equipo.',
    }
  }

  const delta = cpuTier - gpuTier
  const posicion = 0.5 + clamp(delta, -4, 4) / 8
  const detalle = DETALLE[escenario]

  if (delta >= 2) {
    // La GPU es la que se queda corta.
    const alta = delta >= 3 || escenario === 'juegos'
    return {
      estado: 'gpu',
      delta,
      posicion,
      severidad: alta ? 'alta' : 'media',
      etiqueta: alta ? 'GPU muy por debajo' : 'La GPU limita',
      detalle: detalle.gpu,
    }
  }

  if (delta <= -2) {
    // La CPU es la que se queda corta.
    const alta = delta <= -3 || escenario === 'trabajo'
    return {
      estado: 'cpu',
      delta,
      posicion,
      severidad: alta ? 'alta' : 'media',
      etiqueta: alta ? 'CPU muy por debajo' : 'La CPU limita',
      detalle: detalle.cpu,
    }
  }

  return {
    estado: 'equilibrado',
    delta,
    posicion,
    severidad: 'ninguna',
    etiqueta: 'Equilibrado',
    detalle: detalle.equilibrado,
  }
}

export interface MejoraSugerida {
  categoria: 'cpu' | 'gpu'
  componente: ComponenteCore
  /** Precio de la pieza sugerida menos el de la pieza actual (puede ser menor). */
  deltaPrecio: number
  /** Cuántos tiers sube respecto de la pieza actual. */
  subeTiers: number
}

/**
 * Elige la pieza más barata del catálogo que cierra (o reduce) la brecha.
 *
 * `candidatos` debe venir ya filtrado por compatibilidad con el resto del
 * montaje: aquí no se evalúan reglas, solo precio y tier. Devuelve `null` si no
 * hay ninguna pieza que mejore la situación.
 */
export function sugerirMejora(
  balance: Balance,
  sel: Seleccion,
  candidatos: readonly ComponenteCore[],
): MejoraSugerida | null {
  if (balance.estado !== 'cpu' && balance.estado !== 'gpu') return null

  const categoria = balance.estado
  const actual = sel[categoria]
  const otro = categoria === 'cpu' ? sel.gpu : sel.cpu
  if (!actual || !otro) return null

  const tierActual = actual.performance_tier
  const tierOtro = otro.performance_tier

  if (typeof tierActual !== 'number' || typeof tierOtro !== 'number') return null

  // Para quedar dentro de ±1 tier hay que alcanzar `tierOtro - 1`.
  const objetivo = Math.max(1, tierOtro - 1)
  if (tierActual >= objetivo) return null

  const precioDe = (c: ComponenteCore) =>
    typeof c.current_price === 'number' && c.current_price > 0 ? c.current_price : null

  const validos = candidatos.filter((c) => {
    const tier = c.performance_tier
    return (
      typeof tier === 'number' && tier > tierActual && precioDe(c) !== null
    )
  })
  if (validos.length === 0) return null

  const alcanzan = validos.filter((c) => (c.performance_tier ?? 0) >= objetivo)
  const base = alcanzan.length > 0 ? alcanzan : validos.slice()

  base.sort((a, b) => {
    const pa = precioDe(a) ?? Infinity
    const pb = precioDe(b) ?? Infinity
    if (alcanzan.length > 0) return pa - pb || (a.performance_tier ?? 0) - (b.performance_tier ?? 0)
    // Sin candidatos que alcancen el objetivo: subir lo máximo posible.
    return (b.performance_tier ?? 0) - (a.performance_tier ?? 0) || pa - pb
  })

  const elegido = base[0]
  const precioElegido = precioDe(elegido)
  if (precioElegido === null) return null

  return {
    categoria,
    componente: elegido,
    deltaPrecio: precioElegido - (precioDe(actual) ?? 0),
    subeTiers: (elegido.performance_tier ?? tierActual) - tierActual,
  }
}
