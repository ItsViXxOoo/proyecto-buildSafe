export type SeccionId =
  | 'montajes'
  | 'guias'
  | 'comparador'
  | 'simulador'
  | 'blog'
  | 'centro-de-ayuda'
  | 'faq'
  | 'perfil-publico'
  | 'notificaciones'
  | 'contacto'
  | 'terminos'
  | 'privacidad'

export type SeccionInfo = {
  nombre: string
  descripcion: string
}

export const SECCIONES: Record<SeccionId, SeccionInfo> = {
  montajes: {
    nombre: 'Montajes',
    descripcion: 'Todavía no puedes ver ni compartir montajes desde aquí.',
  },
  guias: {
    nombre: 'Guías',
    descripcion: 'Todavía no están disponibles las guías.',
  },
  comparador: {
    nombre: 'Comparador',
    descripcion: 'Todavía no puedes comparar componentes desde aquí.',
  },
  simulador: {
    nombre: 'Simulador',
    descripcion: 'Todavía no está disponible el simulador.',
  },
  blog: {
    nombre: 'Blog',
    descripcion: 'Todavía no está disponible el blog.',
  },
  'centro-de-ayuda': {
    nombre: 'Centro de ayuda',
    descripcion: 'Todavía no está disponible el centro de ayuda.',
  },
  faq: {
    nombre: 'Preguntas frecuentes',
    descripcion: 'Todavía no están disponibles las preguntas frecuentes.',
  },
  'perfil-publico': {
    nombre: 'Perfil público',
    descripcion: 'Todavía no está disponible el perfil público.',
  },
  notificaciones: {
    nombre: 'Notificaciones',
    descripcion: 'Todavía no están disponibles las notificaciones.',
  },
  contacto: {
    nombre: 'Contacto',
    descripcion: 'Todavía no está disponible el formulario de contacto.',
  },
  terminos: {
    nombre: 'Términos',
    descripcion: 'Todavía no están publicados los términos.',
  },
  privacidad: {
    nombre: 'Privacidad',
    descripcion: 'Todavía no está publicada la política de privacidad.',
  },
}

export function esSeccionId(valor: string | undefined): valor is SeccionId {
  return (
    valor !== undefined &&
    Object.prototype.hasOwnProperty.call(SECCIONES, valor)
  )
}
