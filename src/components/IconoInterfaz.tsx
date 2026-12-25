import './icono-interfaz.css'

export function IconoInterfaz({ nombre, className }: { nombre: string; className?: string }) {
  return <span className={className ? `interfaz-icono ${className}` : 'interfaz-icono'} data-icono={nombre} aria-hidden="true" />
}
