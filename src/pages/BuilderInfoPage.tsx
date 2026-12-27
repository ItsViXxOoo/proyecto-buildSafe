import { CabeceraPagina } from '../components/CabeceraPagina'
import { ModosArmado } from '../components/ModosArmado'

export function BuilderInfoPage() {
  return (
    <div className="social-page">
      <div className="container social-container">
        <CabeceraPagina
          titulo="Dos formas de configurar tu PC"
          descripcion="Parte de una recomendación guiada o elige cada componente. Puedes probar ambos modos sin iniciar sesión."
          icono="desktop_windows"
        />
        <ModosArmado />
      </div>
    </div>
  )
}
