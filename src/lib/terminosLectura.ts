// Términos lo bastante específicos para marcar en texto escrito por autores.
const TERMINOS = {
  'Procesador (CPU)': ['CPU'],
  'Placa de video (GPU)': ['GPU'],
  'Memoria RAM': ['memoria RAM', 'RAM'],
  Socket: ['socket', 'sockets'],
  'Slots de memoria': ['slots de memoria', 'slots'],
  BIOS: ['BIOS'],
  AM5: ['AM5'],
  Chipset: ['chipset'],
  'Formato M.2': ['M.2'],
  NVMe: ['NVMe'],
  PCIe: ['PCIe'],
  SATA: ['SATA'],
  DDR4: ['DDR4'],
  DDR5: ['DDR5'],
  'Doble canal': ['doble canal', 'dual channel'],
  ATX: ['ATX'],
  'Disco SSD': ['SSD'],
  'Fuente (PSU)': ['fuente de poder', 'PSU'],
  'Cables modulares': ['cables modulares', 'fuente modular'],
  Refrigeración: ['cooler', 'coolers', 'disipador', 'disipadores'],
  '80 PLUS': ['80 PLUS'],
  OCP: ['OCP'],
  OVP: ['OVP'],
  UVP: ['UVP'],
  OPP: ['OPP'],
  SCP: ['SCP'],
  Watts: ['watts'],
  'Consumo (TDP)': ['TDP'],
  VRAM: ['VRAM'],
  FPS: ['FPS'],
  Resolución: ['resolución', 'resolucion', '1080p', '1440p', '4K'],
  '3DMark Time Spy': ['3DMark Time Spy', 'Time Spy'],
  '3DMark Port Royal': ['3DMark Port Royal', 'Port Royal'],
  Benchmark: ['benchmark', 'benchmarks'],
  'Cuello de botella': ['cuello de botella', 'cuellos de botella'],
  'Trazado de rayos': ['trazado de rayos', 'ray tracing'],
  Reescalado: ['reescalado'],
  'Generación de cuadros': ['generación de cuadros', 'generación de fotogramas'],
  'Percentil bajo': ['percentil bajo', '1% low'],
  Overclock: ['overclock', 'overclocking'],
  RGB: ['RGB'],
  Gaming: ['gaming'],
  Streaming: ['streaming'],
}

const porPalabra = new Map(
  Object.entries(TERMINOS).flatMap(([termino, palabras]) =>
    palabras.map((palabra) => [palabra.toLowerCase(), termino] as const),
  ),
)
const alternativas = [...porPalabra.keys()]
  .sort((a, b) => b.length - a.length)
  .map((palabra) => palabra.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&'))
  .join('|')
const PATRON = new RegExp(
  'https?://[^\\s<>]+|(?<![\\p{L}\\p{N}_])(?:' + alternativas + ')(?![\\p{L}\\p{N}_])',
  'giu',
)

export type FragmentoLectura = { texto: string; termino?: string }

export function anotarTerminos(texto: string, vistos = new Set<string>()): FragmentoLectura[] {
  const fragmentos: FragmentoLectura[] = []
  let inicio = 0
  for (const { 0: palabra, index } of texto.matchAll(PATRON)) {
    const termino = porPalabra.get(palabra.toLowerCase())
    if (!termino || vistos.has(termino)) continue

    vistos.add(termino)
    if (index > inicio) fragmentos.push({ texto: texto.slice(inicio, index) })
    fragmentos.push({ texto: palabra, termino })
    inicio = index + palabra.length
  }
  if (inicio < texto.length) fragmentos.push({ texto: texto.slice(inicio) })
  return fragmentos
}
