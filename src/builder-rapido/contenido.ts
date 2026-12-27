// Contenido compartido del lenguaje simple de BuildSafe.
// Una sola fuente para el Modo Rápido, la portada y el detalle de componente.
// Regla: nada de siglas sin explicación y ningún beneficio que el motor no cumpla.
import { RESOLUCIONES_MONITOR } from '../lib/resoluciones'

export const USO_LABELS: Record<string, string> = {
  gaming: 'Juegos',
  oficina: 'Trabajo y estudio',
  edicion: 'Edición de video',
  streaming: 'Transmisión en vivo',
}

export const RESOLUCION_LABELS = Object.fromEntries(
  RESOLUCIONES_MONITOR.map(({ valor, nombre }) => [valor, nombre]),
)

export const PRIORIDAD_LABELS: Record<string, string> = {
  rendimiento: 'Máxima velocidad',
  equilibrio: 'Equilibrio',
  silencio: 'Silencio',
}

export interface GlosarioItem {
  termino: string
  definicion: string
}

export const GLOSARIO: GlosarioItem[] = [
  {
    termino: 'Procesador (CPU)',
    definicion:
      'Es el cerebro de la PC. Hace los cálculos y coordina todo. Cuanto más potente, más rápido abren los programas y mejor responde el juego.',
  },
  {
    termino: 'Placa de video (GPU)',
    definicion:
      'Es la pieza que dibuja la imagen en la pantalla. Se encarga de los juegos y del video, y es la que más influye en la fluidez.',
  },
  {
    termino: 'Memoria RAM',
    definicion:
      'Es el espacio de trabajo inmediato. Guarda lo que estás usando en el momento; si es poca, la PC se pone lenta al abrir muchas cosas.',
  },
  {
    termino: 'Placa madre',
    definicion:
      'Es la base que conecta todas las piezas entre sí. Tiene que ser compatible con el procesador y con el tipo de memoria.',
  },
  {
    termino: 'Disco SSD',
    definicion:
      'Es donde se guardan el sistema, los programas y tus archivos. Un SSD hace que la PC arranque y abra todo mucho más rápido que un disco mecánico.',
  },
  {
    termino: 'Fuente (PSU)',
    definicion:
      'Es la que entrega energía a todas las piezas. Tiene que tener potencia suficiente y ser de una marca confiable.',
  },
  {
    termino: 'Gabinete',
    definicion:
      'Es la caja que contiene y protege las piezas. Define qué tamaño de placa y de placa de video entran.',
  },
  {
    termino: 'Refrigeración',
    definicion:
      'Mantiene frío el procesador. Sin buena refrigeración, la PC puede calentarse y bajar su velocidad para protegerse.',
  },
  {
    termino: 'Socket',
    definicion:
      'Es el enchufe donde va el procesador en la placa madre. Si no coincide, las dos piezas no se pueden usar juntas.',
  },
  {
    termino: 'Overclock',
    definicion:
      'Es configurar el procesador para que trabaje por encima de sus frecuencias de fábrica. Puede aumentar el consumo y el calor.',
  },
  {
    termino: 'RGB',
    definicion:
      'Iluminación de colores del gabinete y del sistema de refrigeración. Su función es decorativa.',
  },
  {
    termino: 'Resolución',
    definicion:
      'Es la cantidad de píxeles que componen la imagen. Cuantos más píxeles, más detalle puede mostrar y más trabajo tiene la placa de video al jugar.',
  },
  {
    termino: 'FPS',
    definicion:
      'Son las imágenes por segundo que muestra el juego. Más FPS significa una imagen más fluida.',
  },
  {
    termino: 'Nivel de rendimiento',
    definicion:
      'Es una escala de 1 a 5 que compara una pieza con otras de su misma categoría. No significa que sea mejor o peor que otro tipo de pieza.',
  },
  {
    termino: 'Compatible',
    definicion:
      'Significa que las piezas pueden funcionar juntas: encajan físicamente y se entienden entre sí.',
  },
]

export interface TipoInfo {
  label: string
  rol: string
  explicacion: string
}

export const TIPO_INFO: Record<string, TipoInfo> = {
  cpu: {
    label: 'Procesador',
    rol: 'El cerebro',
    explicacion:
      'Hace los cálculos y coordina todo. Cuanto más potente, más rápido abren los programas y mejor responde el juego.',
  },
  motherboard: {
    label: 'Placa madre',
    rol: 'La base de todo',
    explicacion:
      'Conecta todas las piezas entre sí. Tiene que ser compatible con el procesador y con la memoria.',
  },
  ram: {
    label: 'Memoria RAM',
    rol: 'El espacio de trabajo',
    explicacion:
      'Guarda lo que estás usando en el momento. Si es poca, la PC se pone lenta al abrir muchas cosas.',
  },
  gpu: {
    label: 'Placa de video',
    rol: 'La que dibuja la imagen',
    explicacion:
      'Se encarga de los juegos y del video. Es la pieza que más influye en la fluidez.',
  },
  storage: {
    label: 'Disco',
    rol: 'Donde guardas todo',
    explicacion:
      'Guarda el sistema, los programas y tus archivos. Un SSD hace que la PC arranque y abra todo mucho más rápido.',
  },
  psu: {
    label: 'Fuente',
    rol: 'La que da energía',
    explicacion:
      'Alimenta todas las piezas. Tiene que tener potencia suficiente y ser de buena calidad.',
  },
  case: {
    label: 'Gabinete',
    rol: 'La caja que contiene todo',
    explicacion:
      'Protege las piezas y define qué tamaño de placa y de placa de video entran.',
  },
  cooler: {
    label: 'Refrigeración',
    rol: 'La que mantiene frío el procesador',
    explicacion:
      'Evita que el procesador se caliente y baje su velocidad para protegerse.',
  },
}

export const NIVELES: Record<number, { label: string; descripcion: string }> = {
  1: { label: 'Básico', descripcion: 'Alcanza para tareas simples.' },
  2: { label: 'Entrada', descripcion: 'Cumple para un uso liviano.' },
  3: { label: 'Intermedio', descripcion: 'Buena opción para la mayoría.' },
  4: { label: 'Alto', descripcion: 'Rinde muy bien en tareas exigentes.' },
  5: { label: 'Tope', descripcion: 'Lo más potente de su categoría.' },
}

export function nivelDe(tier: number | null | undefined) {
  if (!tier) return null
  const nivel = Math.min(5, Math.max(1, Math.round(tier)))
  return { nivel, ...NIVELES[nivel] }
}

/** Texto de presupuesto orientativo: nunca promete un resultado exacto. */
export function textoPresupuesto(valor: number): string {
  if (valor < 700) {
    return 'Con este monto apuntamos a una PC para tareas básicas: navegar, estudiar y trabajar con documentos.'
  }
  if (valor < 1300) {
    return 'Con este monto apuntamos a una PC para jugar en Full HD con buena fluidez.'
  }
  if (valor < 2200) {
    return 'Con este monto apuntamos a una PC para jugar en 2K o editar video.'
  }
  return 'Este presupuesto permite buscar una PC para jugar en 4K, editar proyectos exigentes o transmitir en vivo.'
}

/** Motivo breve de por qué el motor eligió ese tipo de componente para ese uso. */
export function motivoComponente(slug: string, uso: string | null): string {
  switch (slug) {
    case 'cpu':
      if (uso === 'oficina') return 'Para que los programas abran rápido y puedas trabajar sin esperas.'
      if (uso === 'edicion') return 'Para renderizar y exportar más rápido.'
      return 'Para que el juego y los programas respondan rápido.'
    case 'motherboard':
      return 'Es la base que conecta todo y permite que las piezas funcionen juntas.'
    case 'ram':
      if (uso === 'edicion' || uso === 'streaming') {
        return 'Para trabajar con varios programas pesados al mismo tiempo.'
      }
      return 'Para que puedas tener varias cosas abiertas sin que se ponga lenta.'
    case 'gpu':
      if (uso === 'oficina') {
        return 'No hace falta una placa aparte: el procesador ya trae gráficos integrados.'
      }
      return 'Es la pieza que más hace por la fluidez de los juegos y el video.'
    case 'storage':
      return 'Para que la PC arranque rápido y tengas espacio para tus archivos.'
    case 'psu':
      return 'Para alimentar todas las piezas con seguridad.'
    case 'case':
      return 'Para que todas las piezas entren y se mantengan protegidas.'
    case 'cooler':
      return 'Para que el procesador no se caliente y mantenga su velocidad.'
    default:
      return ''
  }
}

/**
 * Traduce las notas técnicas del motor (`relajaciones`) a lenguaje simple.
 * No oculta el ajuste: explica que se hizo y por qué.
 */
export function textoRelajacion(relajacion: string): string {
  const r = relajacion.toLowerCase()

  if (r.includes('overclock')) {
    return 'No encontramos un procesador preparado para overclock dentro del presupuesto. Igual armamos la mejor opción posible.'
  }
  if (r.includes('wifi')) {
    return 'No encontramos una placa madre con WiFi compatible con el procesador. La PC se conecta por cable de red.'
  }
  if (r.includes('igpu') || r.includes('gráficos')) {
    return 'No encontramos un procesador con gráficos integrados. Puede hacer falta una placa de video aparte.'
  }
  if (r.includes('gpu discreta imposible')) {
    return 'Con este presupuesto no alcanza para una placa de video aparte. Usamos los gráficos del procesador.'
  }
  if (r.includes('gpu') && (r.includes('tier') || r.includes('presupuesto'))) {
    return 'La placa de video ideal para tu monitor no entraba en el presupuesto. Elegimos la mejor alternativa posible.'
  }
  if (r.includes('dual channel') || r.includes('módulo único') || r.includes('modulo unico')) {
    return 'Usamos un solo módulo de memoria para no pasarnos del presupuesto.'
  }
  if (r.includes('ram')) {
    return 'Ajustamos la memoria para que entre en el presupuesto. Es la mayor cantidad posible por ese precio.'
  }
  if (r.includes('ssd') || r.includes('storage') || r.includes('disco')) {
    return 'El disco más rápido no entraba en el presupuesto. Elegimos la mejor opción de almacenamiento posible.'
  }
  if (r.includes('cooler') || r.includes('refriger')) {
    return 'Ajustamos la refrigeración para respetar el presupuesto.'
  }
  if (r.includes('psu') || r.includes('fuente') || /\bw\b/.test(r)) {
    return 'La fuente tiene poco margen de potencia frente al consumo estimado. Revisa los avisos de compatibilidad.'
  }
  if (r.includes('case') || r.includes('gabinete') || r.includes('form factor')) {
    return 'Ajustamos el gabinete para que las piezas entren correctamente.'
  }
  if (r.includes('pareja cpu') || r.includes('cpu+mb') || r.includes('cpu')) {
    return 'Ajustamos procesador y placa madre para que entren en el presupuesto.'
  }
  return 'Ajustamos una pieza para no pasarnos del presupuesto.'
}
