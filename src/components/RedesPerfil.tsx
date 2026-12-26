import { normalizarRedPerfil, REDES_PERFIL, type RedesPerfil as DatosRedes } from '../lib/redesPerfil'
import { IconoInterfaz } from './IconoInterfaz'

export function RedesPerfil({ perfil }: { perfil: DatosRedes }) {
  const redes = REDES_PERFIL.flatMap(({ campo, nombre }) => {
    const enlace = normalizarRedPerfil(campo, perfil[campo])
    return enlace ? [{ nombre, enlace }] : []
  })
  if (redes.length === 0) return null

  return (
    <section className="perfil-redes" aria-label="Redes sociales">
      {redes.map(({ nombre, enlace }) => (
        <a key={nombre} className="btn btn-ghost" href={enlace} target="_blank" rel="noopener noreferrer">
          {nombre} <IconoInterfaz nombre="arrow_outward" />
        </a>
      ))}
    </section>
  )
}
