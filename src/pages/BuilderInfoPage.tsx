import { CabeceraPagina } from '../components/CabeceraPagina'
import { ModosArmado } from '../components/ModosArmado'

export function BuilderInfoPage() {
  return (
    <div className="social-page">
      <div className="container social-container">
        <CabeceraPagina
          titulo="Elegí cómo querés armar tu PC"
          descripcion="Partí de una recomendación guiada o elegí cada componente. Podés probar ambos modos sin iniciar sesión."
          icono="desktop_windows"
        />
        <ModosArmado />
      </div>
    </div>
  )
}
