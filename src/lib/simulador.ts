// Simulador determinista de rendimiento relativo y cuello de botella.
//
// No usa FPS ni mediciones inventadas: cada área recibe un índice de capacidad
// de 0 a 100 calculado con datos que existen en el catálogo (nivel de
// rendimiento, capacidad/velocidad de RAM, tipo de disco, potencia/certificación
// de la fuente y refrigeración declarada). El escenario solo cambia el peso de
// cada área en el promedio final. Las reglas están documentadas en la UI.
import type { Componente } from './catalogo'

export type AreaId = 'cpu' | 'gpu' | 'ram' | 'storage' | 'psu' | 'cooler'
export type EscenarioSimId =
  | 'gaming-1080p'
  | 'gaming-1440p'
  | 'gaming-4k'
  | 'trabajo'
  | 'edicion'

export type PiezasSim = Partial<Record<AreaId, Componente | null | undefined>>

export const AREAS_SIM: readonly {
  id: AreaId
  label: string
  icono: string
  descripcion: string
}[] = [
  { id: 'cpu', label: 'Procesador', icono: 'memory', descripcion: 'Nivel de rendimiento del catálogo.' },
  { id: 'gpu', label: 'Tarjeta gráfica', icono: 'video_camera_back', descripcion: 'Nivel de rendimiento del catálogo.' },
  { id: 'ram', label: 'Memoria RAM', icono: 'memory_alt', descripcion: 'Capacidad (70%) y velocidad (30%).' },
  { id: 'storage', label: 'Almacenamiento', icono: 'hard_drive', descripcion: 'Tipo, interfaz y capacidad.' },
  { id: 'psu', label: 'Fuente', icono: 'power', descripcion: 'Margen de potencia y certificación.' },
  { id: 'cooler', label: 'Refrigeración', icono: 'ac_unit', descripcion: 'Tipo, altura, socket y TDP de la CPU.' },
]

export interface EscenarioSim {
  id: EscenarioSimId
  label: string
  descripcion: string
  icono: string
  pesos: Record<AreaId, number>
}

export const ESCENARIOS_SIM: readonly EscenarioSim[] = [
  {
    id: 'gaming-1080p',
    label: 'Gaming 1080p',
    descripcion: 'En Full HD importan tanto el procesador como la tarjeta gráfica.',
    icono: 'sports_esports',
    pesos: { cpu: 0.28, gpu: 0.3, ram: 0.16, storage: 0.1, psu: 0.08, cooler: 0.08 },
  },
  {
    id: 'gaming-1440p',
    label: 'Gaming 1440p',
    descripcion: 'En QHD la tarjeta gráfica dibuja más píxeles y tiene más peso en el índice.',
    icono: 'sports_esports',
    pesos: { cpu: 0.24, gpu: 0.36, ram: 0.14, storage: 0.1, psu: 0.08, cooler: 0.08 },
  },
  {
    id: 'gaming-4k',
    label: 'Gaming 4K',
    descripcion: 'En 4K la tarjeta gráfica tiene el mayor peso porque dibuja muchos más píxeles.',
    icono: 'sports_esports',
    pesos: { cpu: 0.18, gpu: 0.42, ram: 0.14, storage: 0.1, psu: 0.08, cooler: 0.08 },
  },
  {
    id: 'trabajo',
    label: 'Trabajo y productividad',
    descripcion: 'Para trabajar con documentos, navegar y usar varias aplicaciones, pesan más el procesador, la memoria y el almacenamiento.',
    icono: 'work',
    pesos: { cpu: 0.34, gpu: 0.1, ram: 0.24, storage: 0.2, psu: 0.06, cooler: 0.06 },
  },
  {
    id: 'edicion',
    label: 'Edición y contenido',
    descripcion: 'Para editar video y contenido, el procesador, la tarjeta gráfica, la memoria y el almacenamiento tienen un peso parecido.',
    icono: 'movie_edit',
    pesos: { cpu: 0.28, gpu: 0.22, ram: 0.22, storage: 0.18, psu: 0.05, cooler: 0.05 },
  },
]

export const DOCUMENTACION_SIMULADOR: readonly string[] = [
  'Cada área recibe un índice de capacidad de 0 a 100 con datos del catálogo. No es una medición de FPS ni una prueba de rendimiento real.',
  'Procesador y tarjeta gráfica: nivel de rendimiento del catálogo (1 a 5) × 20. Si el nivel no está informado, el área queda como «sin datos».',
  'Memoria RAM: 70% por capacidad y 30% por velocidad, con escala por tramos (4/8/16/24/32/64 GB y 1600/2400/3200/3600/5600/6400 MT/s).',
  'Almacenamiento: base según tipo (HDD 20, SSD 55, otro 40), más un extra por NVMe/PCIe según generación declarada, más un ajuste por capacidad.',
  'Fuente: margen de potencia frente al consumo TDP estimado de CPU y GPU multiplicado por 1,3, más un pequeño bono por certificación 80 Plus declarada (hasta +8).',
  'Refrigeración: tipo (líquida o aire), altura del disipador, compatibilidad de socket declarada y TDP de la CPU. Si los sockets no coinciden, el área queda limitada a 20.',
  'El resultado general es el promedio ponderado de las áreas disponibles según el escenario elegido. Las áreas sin datos se excluyen y se avisan.',
  'El cuello de botella probable es simplemente el área con el índice más bajo (desempate por mayor peso en el escenario). No se expresa como porcentaje ni como FPS.',
]

const PUNTOS_RAM_CAPACIDAD: [number, number][] = [
  [4, 10],
  [8, 30],
  [16, 65],
  [24, 80],
  [32, 90],
  [64, 100],
]

const PUNTOS_RAM_VELOCIDAD: [number, number][] = [
  [1600, 25],
  [2133, 35],
  [2400, 45],
  [2666, 50],
  [3000, 55],
  [3200, 65],
  [3600, 75],
  [4000, 80],
  [4800, 85],
  [5200, 90],
  [5600, 95],
  [6400, 100],
]

function clampPuntaje(valor: number): number {
  return Math.max(0, Math.min(100, Math.round(valor)))
}

function numero(valor: unknown): number | null {
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  if (typeof valor === 'string' && valor.trim() !== '') {
    const n = Number(valor)
    if (Number.isFinite(n)) return n
  }
  return null
}

function specsDe(c: Componente | null | undefined): Record<string, unknown> {
  const sp = c?.specs
  return sp && typeof sp === 'object' && !Array.isArray(sp)
    ? (sp as Record<string, unknown>)
    : {}
}

/** Interpolación lineal por tramos; fuera de rango usa el valor del extremo. */
function interpolar(x: number, puntos: [number, number][]): number {
  if (x <= puntos[0][0]) return puntos[0][1]
  for (let i = 1; i < puntos.length; i += 1) {
    const [x1, y1] = puntos[i - 1]
    const [x2, y2] = puntos[i]
    if (x <= x2) {
      if (x2 === x1) return y2
      return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1)
    }
  }
  return puntos[puntos.length - 1][1]
}

function fmtCapacidad(gb: number): string {
  if (gb >= 1000) {
    return `${(gb / 1000).toLocaleString('es-CL', { maximumFractionDigits: 1 })} TB`
  }
  return `${gb.toLocaleString('es-CL')} GB`
}

function formatearNumero(n: number): string {
  return n.toLocaleString('es-CL', { maximumFractionDigits: 2 })
}

interface PuntajeArea {
  score: number | null
  detalle: string
  avisos: string[]
}

function tdpCpu(c: Componente | null | undefined): number | null {
  if (!c) return null
  return numero(c.tdp_w) ?? numero(specsDe(c).tdp)
}

function tdpGpu(c: Componente | null | undefined): number | null {
  if (!c) return null
  return numero(c.tdp_w) ?? numero(specsDe(c).gpu_tdp)
}

function puntajeCpu(c: Componente): PuntajeArea {
  const sp = specsDe(c)
  const tier = numero(c.performance_tier)
  if (tier == null || tier < 1) {
    return { score: null, detalle: 'El catálogo no informa el nivel de rendimiento de este procesador.', avisos: [] }
  }
  const pcmark = numero(sp.pcmark_10_score)
  const detalle = [
    `Nivel de rendimiento ${tier}/5`,
    pcmark != null ? `PCMark 10 informado: ${formatearNumero(pcmark)}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return { score: clampPuntaje(Math.min(5, tier) * 20), detalle, avisos: [] }
}

function puntajeGpu(c: Componente): PuntajeArea {
  const sp = specsDe(c)
  const tier = numero(c.performance_tier)
  if (tier == null || tier < 1) {
    return { score: null, detalle: 'El catálogo no informa el nivel de rendimiento de esta tarjeta gráfica.', avisos: [] }
  }
  const timeSpy = numero(sp.gpu_tdmark_time_spy_score)
  const detalle = [
    `Nivel de rendimiento ${tier}/5`,
    timeSpy != null ? `Time Spy informado: ${formatearNumero(timeSpy)}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return { score: clampPuntaje(Math.min(5, tier) * 20), detalle, avisos: [] }
}

function puntajeRam(c: Componente): PuntajeArea {
  const sp = specsDe(c)
  const capacidadMb = numero(sp.capacity_total_capacity_value) ?? numero(sp.capacity_value)
  const capGb =
    numero(c.capacity_gb) ??
    (capacidadMb != null ? capacidadMb / 1024 : null)
  const velocidad = numero(c.speed_mts) ?? numero(sp.bus_frequency_value)
  if (capGb == null || capGb <= 0) {
    return { score: null, detalle: 'El catálogo no informa la capacidad de esta memoria.', avisos: [] }
  }
  const puntosCap = interpolar(capGb, PUNTOS_RAM_CAPACIDAD)
  const puntosVel = velocidad != null ? interpolar(velocidad, PUNTOS_RAM_VELOCIDAD) : 60
  const score = clampPuntaje(0.7 * puntosCap + 0.3 * puntosVel)
  const tipo = c.ram_type ?? (typeof sp.ram_type === 'string' ? sp.ram_type : null)
  const detalle = [
    fmtCapacidad(capGb),
    velocidad != null ? `${formatearNumero(velocidad)} MT/s` : 'velocidad sin dato',
    tipo,
  ]
    .filter(Boolean)
    .join(' · ')
  return { score, detalle, avisos: [] }
}

function puntajeStorage(c: Componente): PuntajeArea {
  const sp = specsDe(c)
  const tipo = String(sp.type_name ?? '').toUpperCase()
  const interfaz = String(sp.bus_unicode ?? sp.interface ?? c.interface ?? '')
  const interfazMayus = interfaz.toUpperCase()
  const capGb = numero(c.capacity_gb) ?? numero(sp.capacity_value)

  const esHdd = tipo.includes('HDD')
  let score = esHdd ? 20 : tipo.includes('SSD') ? 55 : 40
  const esNvme = interfazMayus.includes('NVME') || interfazMayus.includes('PCIE')
  if (!esHdd && esNvme) {
    if (/5\.0/.test(interfazMayus)) score += 35
    else if (/4\.0/.test(interfazMayus)) score += 25
    else if (/3\.0/.test(interfazMayus)) score += 12
    else score += 16
  }
  if (capGb != null) {
    if (capGb >= 4000) score += 10
    else if (capGb >= 2000) score += 8
    else if (capGb >= 1000) score += 5
    else if (capGb >= 500) score += 2
    else if (capGb < 256) score -= 10
  }
  const detalle = [
    tipo || 'tipo sin dato',
    interfaz || 'interfaz sin dato',
    capGb != null ? fmtCapacidad(capGb) : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return { score: clampPuntaje(score), detalle, avisos: [] }
}

function puntajePsu(
  c: Componente,
  cpu: Componente | null | undefined,
  gpu: Componente | null | undefined,
): PuntajeArea {
  const sp = specsDe(c)
  const watts = numero(c.psu_watts) ?? numero(sp.power_value)
  const cpuTdp = tdpCpu(cpu) ?? 0
  const gpuTdp = tdpGpu(gpu) ?? 0
  const consumo = Math.round(cpuTdp + gpuTdp)
  if (watts == null || watts <= 0) {
    return { score: null, detalle: 'El catálogo no informa la potencia de esta fuente.', avisos: [] }
  }
  const recomendado = Math.ceil(consumo * 1.3)
  const avisos: string[] = []
  let score: number
  if (consumo <= 0) {
    score = 70
  } else {
    const margen = watts / recomendado
    if (margen >= 1.6) score = 100
    else if (margen >= 1.35) score = 90
    else if (margen >= 1.15) score = 80
    else if (margen >= 1.0) score = 65
    else if (margen >= 0.9) score = 40
    else score = 15
  }

  const certRaw =
    typeof sp.certification_unicode === 'string' ? sp.certification_unicode.trim() : ''
  const cert = certRaw.toLowerCase()
  let bono = 0
  if (cert.includes('titanium')) bono = 8
  else if (cert.includes('platinum')) bono = 6
  else if (cert.includes('gold')) bono = 4
  else if (cert.includes('silver')) bono = 2
  else if (cert.includes('bronze')) bono = 1

  if (consumo > 0 && watts < recomendado) {
    avisos.push(
      `La fuente de ${formatearNumero(watts)} W queda por debajo de los ${recomendado} W recomendados para el consumo estimado de ${consumo} W (TDP × 1,3).`,
    )
  }
  const detalle = [
    `${formatearNumero(watts)} W`,
    certRaw ? certRaw : 'certificación sin dato',
    consumo > 0 ? `consumo estimado ${consumo} W (recomendado ${recomendado} W)` : 'sin consumo estimado',
  ].join(' · ')
  return { score: clampPuntaje(score + bono), detalle, avisos }
}

function puntajeCooler(
  c: Componente,
  cpu: Componente | null | undefined,
): PuntajeArea {
  const sp = specsDe(c)
  const esLiquida = /l[ií]quida/i.test(String(sp.type_name ?? ''))
  const altura = numero(c.cooler_height_mm) ?? numero(sp.height)
  let score = esLiquida
    ? 88
    : altura != null
      ? altura >= 150
        ? 78
        : altura >= 130
          ? 68
          : 58
      : 60
  if (sp.has_heatpipes === true || sp.has_heatpipes === 'true') score += 4

  const cpuTdp = tdpCpu(cpu)
  if (cpuTdp != null) {
    if (cpuTdp >= 150 && score < 85) score -= 15
    else if (cpuTdp >= 105 && score < 70) score -= 10
  }

  const avisos: string[] = []
  const sockets = c.cooler_sockets ?? null
  const cpuSocket =
    cpu?.socket ??
    (typeof specsDe(cpu).socket === 'string' ? (specsDe(cpu).socket as string) : null)
  if (sockets && sockets.length > 0 && cpuSocket) {
    const soporta = sockets.some(
      (s) => String(s).toLowerCase() === cpuSocket.toLowerCase(),
    )
    if (!soporta) {
      score = Math.min(score, 20)
      avisos.push(
        `El disipador no declara soporte para el socket ${cpuSocket}. Confirmá la compatibilidad antes de comprar.`,
      )
    }
  } else if ((!sockets || sockets.length === 0) && cpuSocket) {
    avisos.push(
      'El catálogo no informa los sockets soportados por este disipador; verificá el socket de tu placa antes de comprar.',
    )
  }

  const detalle = [
    esLiquida ? 'Refrigeración líquida' : 'Disipador de aire',
    altura != null ? `${formatearNumero(altura)} mm` : null,
    cpuTdp != null ? `CPU ${formatearNumero(cpuTdp)} W` : 'TDP de CPU sin dato',
    sockets && sockets.length > 0 ? `sockets: ${sockets.join(', ')}` : 'sockets sin dato',
  ]
    .filter(Boolean)
    .join(' · ')
  return { score: clampPuntaje(score), detalle, avisos }
}

export type EstadoArea = 'ok' | 'atencion' | 'limitante' | 'sin-datos'

export interface AreaResultado {
  id: AreaId
  label: string
  icono: string
  descripcion: string
  score: number | null
  peso: number
  estado: EstadoArea
  detalle: string
}

export interface EquilibrioResultado {
  etiqueta: string
  tono: 'ok' | 'atencion' | 'alerta'
  detalle: string
}

export interface ResultadoSimulacion {
  escenario: EscenarioSim
  areas: AreaResultado[]
  total: number
  cuello: AreaResultado | null
  siguiente: AreaResultado | null
  equilibrio: EquilibrioResultado
  recomendacion: string
  avisos: string[]
  documentacion: readonly string[]
}

function recomendarPara(id: AreaId, escenario: EscenarioSim): string {
  switch (id) {
    case 'cpu':
      return escenario.id === 'gaming-4k'
        ? 'La CPU es el área más justa, aunque a 4K la GPU manda. Si notás tirones o querés más margen para multitarea, priorizá un procesador de mayor nivel.'
        : 'El procesador es el área más justa. Subir de nivel de CPU (o elegir uno con más núcleos/hilos) dará más margen al resto de las piezas.'
    case 'gpu':
      return escenario.id === 'trabajo'
        ? 'La GPU es el área más justa, pero en trabajo pesa poco. Solo conviene mejorarla si tus tareas usan aceleración gráfica.'
        : 'La tarjeta gráfica es el área más justa. Es la mejora con más impacto para juegos: apuntá a un nivel de rendimiento superior antes que a más CPU.'
    case 'ram':
      return 'La memoria RAM es el área más justa. Pasar a 32 GB (o a una velocidad mayor) evita que el equipo se quede corto al abrir muchas cosas.'
    case 'storage':
      return 'El almacenamiento es el área más justa. Un SSD NVMe PCIe 3.0 o superior mejora arranque, carga de juegos y apertura de programas.'
    case 'psu':
      return 'La fuente es el área más justa: tiene poco margen frente al consumo estimado. Elegí una fuente con más watts y, si podés, mejor certificación.'
    case 'cooler':
      return 'La refrigeración es el área más justa. Un disipador más alto o una líquida compatible con tu socket evita temperaturas altas y pérdida de rendimiento.'
  }
}

/**
 * Calcula el resultado para una selección de piezas y un escenario.
 * Devuelve `null` si no hay ninguna pieza elegida.
 */
export function simularBuild(
  piezas: PiezasSim,
  escenarioId: EscenarioSimId,
): ResultadoSimulacion | null {
  const escenario =
    ESCENARIOS_SIM.find((e) => e.id === escenarioId) ?? ESCENARIOS_SIM[0]
  const { cpu, gpu, ram, storage, psu, cooler } = piezas
  if (!cpu && !gpu && !ram && !storage && !psu && !cooler) return null

  const puntajes: Record<AreaId, PuntajeArea> = {
    cpu: cpu
      ? puntajeCpu(cpu)
      : { score: null, detalle: 'Sin procesador elegido.', avisos: [] },
    gpu: gpu
      ? puntajeGpu(gpu)
      : { score: null, detalle: 'Sin tarjeta gráfica elegida.', avisos: [] },
    ram: ram
      ? puntajeRam(ram)
      : { score: null, detalle: 'Sin memoria RAM elegida.', avisos: [] },
    storage: storage
      ? puntajeStorage(storage)
      : { score: null, detalle: 'Sin almacenamiento elegido.', avisos: [] },
    psu: psu
      ? puntajePsu(psu, cpu, gpu)
      : { score: null, detalle: 'Sin fuente elegida.', avisos: [] },
    cooler: cooler
      ? puntajeCooler(cooler, cpu)
      : { score: null, detalle: 'Sin refrigeración elegida.', avisos: [] },
  }

  const avisos: string[] = []
  for (const area of AREAS_SIM) {
    avisos.push(...puntajes[area.id].avisos)
  }

  const disponibles = AREAS_SIM.map((area) => ({
    area,
    score: puntajes[area.id].score,
    peso: escenario.pesos[area.id],
  })).filter((x): x is { area: (typeof AREAS_SIM)[number]; score: number; peso: number } =>
    x.score != null,
  )

  if (disponibles.length === 0) {
    return {
      escenario,
      areas: AREAS_SIM.map((area) => ({
        id: area.id,
        label: area.label,
        icono: area.icono,
        descripcion: area.descripcion,
        score: null,
        peso: escenario.pesos[area.id],
        estado: 'sin-datos' as const,
        detalle: puntajes[area.id].detalle,
      })),
      total: 0,
      cuello: null,
      siguiente: null,
      equilibrio: {
        etiqueta: 'Sin datos suficientes',
        tono: 'atencion',
        detalle: 'Elegí piezas con datos en el catálogo para obtener un índice.',
      },
      recomendacion:
        'No hay suficientes datos para señalar un cuello de botella. Probá elegir componentes con nivel de rendimiento y especificaciones informadas.',
      avisos,
      documentacion: DOCUMENTACION_SIMULADOR,
    }
  }

  const pesoTotal = disponibles.reduce((acc, x) => acc + x.peso, 0)
  const total = Math.round(
    disponibles.reduce((acc, x) => acc + x.score * x.peso, 0) / pesoTotal,
  )

  const ordenadas = [...disponibles].sort(
    (a, b) => a.score - b.score || b.peso - a.peso,
  )
  const cuelloId = ordenadas[0].area.id
  const siguienteId = ordenadas[1]?.area.id ?? null

  const areas: AreaResultado[] = AREAS_SIM.map((area) => {
    const score = puntajes[area.id].score
    let estado: EstadoArea
    if (score == null) estado = 'sin-datos'
    else if (area.id === cuelloId) estado = 'limitante'
    else if (score < 60) estado = 'atencion'
    else estado = 'ok'
    return {
      id: area.id,
      label: area.label,
      icono: area.icono,
      descripcion: area.descripcion,
      score,
      peso: escenario.pesos[area.id],
      estado,
      detalle: puntajes[area.id].detalle,
    }
  })

  const cuello = areas.find((a) => a.id === cuelloId) ?? null
  const siguiente = siguienteId ? (areas.find((a) => a.id === siguienteId) ?? null) : null

  const min = ordenadas[0].score
  const max = ordenadas[ordenadas.length - 1].score
  const dispersion = max - min
  let equilibrio: EquilibrioResultado
  if (total >= 80 && min >= 65 && dispersion <= 25) {
    equilibrio = {
      etiqueta: 'Muy equilibrado',
      tono: 'ok',
      detalle: 'Todas las áreas rinden a un nivel alto y parecido para el escenario elegido.',
    }
  } else if (total >= 65 && min >= 50 && dispersion <= 35) {
    equilibrio = {
      etiqueta: 'Equilibrado',
      tono: 'ok',
      detalle: 'La configuración tiene buen nivel general, con un área que conviene vigilar.',
    }
  } else if (min >= 40) {
    equilibrio = {
      etiqueta: 'Desbalance moderado',
      tono: 'atencion',
      detalle: 'Hay un área claramente por debajo del resto que puede limitar el resultado.',
    }
  } else {
    equilibrio = {
      etiqueta: 'Desbalance alto',
      tono: 'alerta',
      detalle: 'El área más débil está muy por debajo del resto: conviene mejorarla antes de exigir el equipo.',
    }
  }

  if (disponibles.length < AREAS_SIM.length) {
    const faltantes = AREAS_SIM.filter(
      (a) => !disponibles.some((d) => d.area.id === a.id),
    ).map((a) => a.label.toLowerCase())
    avisos.push(
      `El índice general excluye las áreas sin datos: ${faltantes.join(', ')}.`,
    )
  }

  return {
    escenario,
    areas,
    total,
    cuello,
    siguiente,
    equilibrio,
    recomendacion: recomendarPara(cuelloId, escenario),
    avisos,
    documentacion: DOCUMENTACION_SIMULADOR,
  }
}
