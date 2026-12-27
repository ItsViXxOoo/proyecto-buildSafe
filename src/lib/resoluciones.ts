export const RESOLUCIONES_MONITOR = [
  {
    valor: '1080p',
    nombre: 'Full HD (1080p)',
    pixeles: '1920 × 1080',
    detalle: 'La opción menos exigente para jugar.',
  },
  {
    valor: '1440p',
    nombre: 'QHD (1440p)',
    pixeles: '2560 × 1440',
    detalle: 'Más detalle y mayor demanda gráfica.',
  },
  {
    valor: '4k',
    nombre: '4K (UHD)',
    pixeles: '3840 × 2160',
    detalle: 'La imagen más detallada y exigente.',
  },
] as const

export const AYUDA_RESOLUCION =
  'Busca «Resolución de pantalla» en los ajustes de tu equipo y usa el valor recomendado para tu monitor. Si todavía no sabes cuál vas a usar, empieza por Full HD.'
