import { GLOSARIO } from '../builder-rapido/contenido'

const DEFINICIONES = {
  'Modelo (P/N)': 'Código exacto que el fabricante le da a la pieza. Usalo para distinguir productos con nombres muy parecidos.',
  Arquitectura: 'Diseño interno del chip. Influye en cuánto trabajo puede hacer, incluso entre modelos con la misma frecuencia.',
  Núcleos: 'Unidades del procesador que hacen cálculos. Tener más ayuda cuando un programa puede repartir el trabajo entre ellas.',
  Hilos: 'Tareas que el procesador puede atender en paralelo. Algunos núcleos pueden manejar más de un hilo.',
  'Frecuencia base': 'Ritmo de trabajo de referencia del procesador. Se expresa en GHz y conviene compararlo junto con la arquitectura.',
  'Turbo máx.': 'Ritmo máximo que el procesador puede alcanzar temporalmente cuando tiene margen de energía y temperatura.',
  'Consumo (TDP)': 'Referencia de la carga térmica para dimensionar la refrigeración. El consumo eléctrico real cambia según la tarea y la pieza.',
  'Gráficos integrados': 'Capacidad del procesador para mostrar imagen sin instalar una tarjeta gráfica dedicada, si la placa tiene una salida compatible.',
  'Refrigeración de fábrica': 'Indica el disipador incluido con el procesador. Si no trae uno, vas a necesitar comprar un modelo compatible.',
  'Tipo de RAM': 'Generación de memoria, como DDR4 o DDR5. La placa madre debe admitir esa misma generación.',
  Chipset: 'Conjunto de controladores de la placa madre. Influye en las conexiones, la expansión y las funciones disponibles.',
  'Factor de forma': 'Estándar de tamaño y montaje, como ATX o microATX. Ayuda a comprobar si la pieza cabe y se puede fijar.',
  'Slots de memoria': 'Ranuras de la placa madre donde se instalan los módulos de memoria RAM.',
  'Latencia (CL)': 'Cantidad de ciclos que tarda la memoria en responder a un pedido. Para comparar tiempos también hay que mirar la velocidad.',
  'Frecuencia (MHz)': 'Cantidad de ciclos por segundo. En fichas de memoria, la velocidad de transferencia también puede expresarse en MT/s.',
  Velocidad: 'Transferencias por segundo de la memoria, medidas en MT/s. La placa y el procesador pueden limitar la velocidad disponible.',
  Capacidad: 'Cantidad de datos que la pieza puede guardar. Se suele medir en gigabytes (GB) o terabytes (TB).',
  Módulos: 'Cantidad de piezas de RAM incluidas en el kit. Un kit de 16 GB puede traer una pieza de 16 GB o dos de 8 GB.',
  'Tipo de memoria': 'Tecnología de la memoria de la tarjeta de video, por ejemplo, GDDR6. Es distinta de la RAM de la PC.',
  VRAM: 'Memoria propia de la tarjeta gráfica. Guarda texturas y otros datos de imagen que el chip gráfico necesita usar rápido.',
  'Núcleo GPU': 'Modelo del chip que procesa los gráficos. Dos tarjetas de marcas distintas pueden usar el mismo chip.',
  Tipo: 'Tecnología de la pieza. Por ejemplo, un disco puede ser mecánico (HDD) o de estado sólido (SSD), y un disipador puede funcionar por aire o por líquido.',
  Interfaz: 'Cómo se comunica la pieza con el resto del equipo. Por ejemplo, SATA y PCIe son conexiones usadas por distintos discos.',
  Formato: 'Tamaño y forma física del disco. M.2 es un formato y puede usar conexiones distintas según el modelo.',
  Potencia: 'Energía que la fuente puede entregar a la PC, medida en watts. Conviene dejar margen sobre el consumo estimado.',
  Certificación: 'En fuentes, 80 Plus indica eficiencia energética bajo condiciones de prueba. No mide por sí sola la calidad o la seguridad de la fuente.',
  'Cables modulares': 'Cables de la fuente que se pueden conectar o quitar. Permiten instalar solo los que necesitás. Usá los cables compatibles con el modelo.',
  Iluminación: 'Luces decorativas de la pieza. RGB permite cambiar colores y no añade rendimiento.',
  'Altura máx. de cooler': 'Altura máxima del disipador de aire que cabe en el gabinete. Comparala con la altura del disipador.',
  'Largo máx. de GPU': 'Longitud máxima de tarjeta gráfica que admite el gabinete. Radiadores y ventiladores pueden reducir ese espacio.',
  'Formato máx. de placa': 'Tamaño de placa madre más grande que admite el gabinete. Revisá también los formatos compatibles que indica el fabricante.',
  Longitud: 'Largo físico de la pieza. En una tarjeta gráfica, comparalo con el espacio disponible en el gabinete.',
  Altura: 'Medida vertical de la pieza. Para un disipador de aire, comparala con la altura máxima que admite el gabinete.',
  'Ruido máximo': 'Nivel de sonido indicado en decibeles (dBA). Compará valores medidos en condiciones similares.',
  'Flujo de aire máx.': 'Mayor volumen de aire que puede mover el ventilador. Suele expresarse en CFM, pies cúbicos por minuto.',
  'Flujo de aire mín.': 'Menor volumen de aire que puede mover el ventilador en su rango de funcionamiento.',
  'Velocidad máx. (RPM)': 'Mayor cantidad de vueltas por minuto del ventilador. Más vueltas pueden mover más aire y generar más ruido.',
  'Velocidad mín. (RPM)': 'Menor cantidad de vueltas por minuto a la que puede girar el ventilador.',
  Ventilador: 'Tamaño del ventilador, normalmente en milímetros. Sirve para comprobar si encaja en el soporte o disipador.',
  'Con heatpipes': 'Indica si el disipador tiene tubos que trasladan calor desde la base hacia las aletas, donde lo disipa el aire.',
  Peso: 'Masa de la pieza. Puede ser útil para elegir un soporte para una tarjeta gráfica o un disipador pesado.',
  'WiFi integrado': 'La placa puede conectarse a una red inalámbrica sin comprar un adaptador aparte.',
  'Sockets soportados': 'Tipos de anclaje que admite el disipador. Verificá que incluya el socket de tu placa y los accesorios necesarios.',
  'Formatos soportados': 'Tamaños de placa madre que se pueden instalar en el gabinete, por ejemplo, ATX o microATX.',
  'PCMark 10': 'Prueba de rendimiento para tareas habituales de una PC, como navegar, trabajar con documentos y editar contenido.',
  PassMark: 'Puntaje de una prueba de rendimiento. Compará resultados de la misma categoría y versión.',
  'Cinebench R20 (1 núcleo)': 'Prueba de renderizado que usa un núcleo del procesador. Orienta sobre tareas que aprovechan poco el trabajo en paralelo.',
  'Cinebench R20 (multinúcleo)': 'Prueba de renderizado que usa varios núcleos. Orienta sobre tareas que pueden repartir el trabajo.',
  '3DMark Time Spy': 'Prueba de gráficos 3D con DirectX 12. Sirve para comparar la misma prueba entre modelos.',
  '3DMark Port Royal': 'Prueba 3D que usa trazado de rayos, una técnica que simula reflejos e iluminación.',
  'Resultado estimado': 'Índice de 0 a 100 que orienta sobre las piezas con datos para el uso elegido. No mide FPS ni garantiza la compatibilidad.',
  'Área a revisar': 'Pieza o área con el índice más bajo entre las evaluadas. Es una pista para comparar opciones, no una medición de un cuello de botella real.',
  'Compatibilidad de piezas': 'Revisión de si las piezas pueden funcionar juntas. Incluye conexiones, espacio y potencia según los datos disponibles.',
  'Balance CPU–GPU': 'Compara el procesador con la tarjeta gráfica para el uso elegido. Ayuda a ver cuál podría limitar más al otro.',
  'Consumo estimado': 'Suma orientativa de la energía que necesitan las piezas con datos de consumo. Se expresa en watts.',
  'Fuente sugerida': 'Potencia orientativa de la fuente, con margen sobre el consumo estimado de las piezas seleccionadas.',
} satisfies Record<string, string>

const ALIAS = {
  'Capacidad total': 'Capacidad',
  'Bus de datos': 'Interfaz',
  'Módulos por kit': 'Módulos',
  'Puntaje PCMark 10': 'PCMark 10',
  'Memoria de video': 'VRAM',
  'Formato de placa': 'Factor de forma',
  Rendimiento: 'Nivel de rendimiento',
} satisfies Record<string, string>

const definiciones = new Map([
  ...GLOSARIO.map(({ termino, definicion }) => [termino, definicion] as const),
  ...Object.entries(DEFINICIONES),
])

export const GLOSARIO_COMPLETO = [...definiciones].sort(([a], [b]) => a.localeCompare(b, 'es'))

export function explicarTermino(termino: string) {
  return definiciones.get(ALIAS[termino as keyof typeof ALIAS] ?? termino)
}
