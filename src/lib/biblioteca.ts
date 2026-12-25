export const BIBLIOTECA = {
  configuraciones: '/perfil',
  guardados: '/perfil/biblioteca/montajes',
  guias: '/perfil/biblioteca/guias',
} as const

export function esRutaBiblioteca(pathname: string) {
  return Object.values(BIBLIOTECA).some((ruta) => ruta === pathname.replace(/\/$/, ''))
}
