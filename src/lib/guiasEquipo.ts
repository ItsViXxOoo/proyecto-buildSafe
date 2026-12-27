import type { BloquePublicacion, PublicacionResumen } from './publicaciones'

interface GuiaEquipo {
  portada: string
  alt: string
  siguientePaso: string
  ruta: string
  accion: string
  repaso: BloquePublicacion[]
}

const guias: Record<string, GuiaEquipo> = {
  'como-elegir-una-fuente-de-poder-segura': {
    portada: '/guias-equipo/fuente.webp',
    alt: 'Fuente modular de PC con rejilla de ventilación y cables de alimentación',
    siguientePaso: 'Abrí el armador y revisá la fuente junto con el procesador y la tarjeta gráfica que pensás usar.',
    ruta: '/builder-avanzado',
    accion: 'Revisar en el armador',
    repaso: [
      { type: 'heading', text: 'Qué anotar antes de comparar modelos' },
      { type: 'list', items: [
        'La recomendación de potencia y conectores del fabricante de tu tarjeta gráfica.',
        'El formato de fuente aceptado por el gabinete y el espacio disponible para doblar los cables.',
        'El modelo exacto de fuente y su garantía. Si es modular, usá solamente cables que el fabricante confirme como compatibles con ese modelo.',
      ] },
    ],
  },
  'compatibilidad-basica-socket-ram-y-espacio': {
    portada: '/guias-equipo/compatibilidad.webp',
    alt: 'Placa madre con el socket a la vista, un procesador y dos módulos de memoria',
    siguientePaso: 'Cargá primero tu procesador, placa madre y RAM. Revisá cada aviso y contrastalo con la ficha del fabricante.',
    ruta: '/builder-avanzado',
    accion: 'Revisar mis piezas',
    repaso: [
      { type: 'heading', text: 'Ejemplo de revisión antes de comprar' },
      { type: 'paragraph', text: 'Si el procesador y la placa usan AM5, comprobá igualmente que el procesador figure en la lista de soporte de esa placa y mirá qué versión de BIOS pide. Después verificá el tipo de RAM que admite la placa y el espacio del gabinete para la tarjeta gráfica y el disipador.' },
      { type: 'callout', text: 'Anotá el modelo exacto de cada pieza. Las variantes con nombres muy parecidos pueden cambiar de tamaño o incorporar conectores distintos.' },
    ],
  },
  'que-mirar-en-una-tarjeta-de-video-antes-de-comprar': {
    portada: '/guias-equipo/tarjeta-grafica.webp',
    alt: 'Tarjeta gráfica de PC con tres ventiladores y soporte metálico',
    siguientePaso: 'Agregá los modelos que estás considerando. Compará memoria, dimensiones y consumo antes de abrir los benchmarks.',
    ruta: '/comparador?tipo=gpu',
    accion: 'Comparar tarjetas gráficas',
    repaso: [
      { type: 'heading', text: 'Cómo comparar dos resultados de rendimiento' },
      { type: 'list', items: [
        'Buscá resultados del mismo juego o aplicación, con igual resolución y ajustes gráficos.',
        'Comprobá si el resultado usa trazado de rayos, reescalado o generación de cuadros. Compará también mediciones sin esas funciones cuando puedas.',
        'Mirar el promedio de FPS junto con el percentil bajo ayuda a detectar caídas de fluidez.',
      ] },
      { type: 'callout', text: 'El Simulador de BuildSafe usa un índice general del catálogo. El rendimiento de un juego concreto depende del resto de la PC, la resolución y los ajustes.' },
    ],
  },
}

export const SLUGS_GUIAS_EQUIPO = Object.keys(guias)
export const RUTA_GUIAS_EQUIPO = '/guias?autor=equipo'

export function guiaDelEquipo(pub: Pick<PublicacionResumen, 'slug' | 'author_id'>) {
  return pub.author_id === null && Object.hasOwn(guias, pub.slug) ? guias[pub.slug] : undefined
}
