import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { useAuth } from './lib/auth-context'
import { BuilderRapidoProvider } from './context/BuilderRapidoContext'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { GoogleCallbackPage } from './pages/GoogleCallbackPage'
import { RecuperarContrasenaPage } from './pages/RecuperarContrasenaPage'
import { RestablecerContrasenaPage } from './pages/RestablecerContrasenaPage'
import { AuthShell } from './components/auth/AuthShell'
import { BuilderInfoPage } from './pages/BuilderInfoPage'
import { ComponenteDetallePage } from './pages/ComponenteDetallePage'
import { BuilderRapidoWizard } from './components/BuilderRapidoWizard'
import { PresupuestoStep } from './builder-rapido/PresupuestoStep'
import { UsoStep } from './builder-rapido/UsoStep'
import { ResolucionStep } from './builder-rapido/ResolucionStep'
import { DetallesStep } from './builder-rapido/DetallesStep'
import { FinalizarStep } from './builder-rapido/FinalizarStep'
import { BuilderAvanzadoPage } from './builder-avanzado/BuilderAvanzadoPage'
import { PerfilPage } from './pages/PerfilPage'
import { PerfilPublicoPage } from './pages/PerfilPublicoPage'
import { MontajesPage } from './pages/MontajesPage'
import { MontajeDetallePage } from './pages/MontajeDetallePage'
import { GuiasPage } from './pages/GuiasPage'
import { GuiasMiasPage } from './pages/GuiasMiasPage'
import { GuiaDetallePage } from './pages/GuiaDetallePage'
import { GuiaEditorPage } from './pages/GuiaEditorPage'
import { ComparadorPage } from './pages/ComparadorPage'
import { SimuladorPage } from './pages/SimuladorPage'
import { AyudaPage } from './pages/AyudaPage'
import { EnConstruccionPage } from './pages/EnConstruccionPage'
import { PageSkeleton } from './components/PageSkeleton'
import { BibliotecaLayout } from './components/BibliotecaLayout'
import { DesplazarAlError } from './components/DesplazarAlError'
import { BIBLIOTECA } from './lib/biblioteca'
import { RUTA_GOOGLE } from './lib/authUrl'
import './App.css'
import './components/chrome.css'
import './pages/pages.css'
import './pages/detalle-componente.css'
import './pages/perfil.css'
import './builder-rapido/builder-rapido.css'
import './builder-avanzado/builder-avanzado.css'
import './pages/social.css'
import './pages/herramientas.css'
import './pages/comparador.css'
import './pages/simulador.css'
import './pages/auth.css'
import './components/interfaz.css'

function Layout() {
  const { loading } = useAuth()

  return (
    <>
      <Header />
      <main>
        {loading ? (
          <PageSkeleton />
        ) : (
          <Outlet />
        )}
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <BuilderRapidoProvider>
      <DesplazarAlError />
      <Routes>
        <Route element={<AuthShell />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route path={RUTA_GOOGLE} element={<GoogleCallbackPage />} />
          <Route
            path="/recuperar-contrasena"
            element={<RecuperarContrasenaPage />}
          />
          <Route
            path="/restablecer-contrasena"
            element={<RestablecerContrasenaPage />}
          />
        </Route>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/builder" element={<BuilderInfoPage />} />
          <Route path="/builder-avanzado" element={<BuilderAvanzadoPage />} />
          <Route path={BIBLIOTECA.configuraciones} element={<BibliotecaLayout />}>
            <Route index element={<PerfilPage />} />
            <Route path={BIBLIOTECA.guardados} element={<MontajesPage guardados />} />
            <Route path={BIBLIOTECA.guias} element={<GuiasMiasPage />} />
          </Route>
          <Route path="/perfil/:username" element={<PerfilPublicoPage />} />
          <Route path="/montajes" element={<MontajesPage />} />
          <Route path="/montajes/:id" element={<MontajeDetallePage />} />
          <Route path="/guias" element={<GuiasPage />} />
          <Route path="/guias/mias" element={<Navigate to={BIBLIOTECA.guias} replace />} />
          <Route path="/guias/editor" element={<GuiaEditorPage />} />
          <Route path="/guias/editor/:id" element={<GuiaEditorPage />} />
          <Route path="/guias/:slug" element={<GuiaDetallePage />} />
          <Route path="/comparador" element={<ComparadorPage />} />
          <Route path="/simulador" element={<SimuladorPage />} />
          <Route path="/ayuda" element={<AyudaPage />} />
          <Route path="/builder-rapido" element={<BuilderRapidoWizard />}>
            <Route path="presupuesto" element={<PresupuestoStep />} />
            <Route path="uso" element={<UsoStep />} />
            <Route path="resolucion" element={<ResolucionStep />} />
            <Route path="detalles" element={<DetallesStep />} />
            <Route path="finalizar" element={<FinalizarStep />} />
          </Route>
          <Route path="/componente/:id" element={<ComponenteDetallePage />} />
          <Route path="/en-construccion" element={<EnConstruccionPage generica />} />
          <Route path="/en-construccion/:seccion" element={<EnConstruccionPage />} />
          <Route path="*" element={<EnConstruccionPage />} />
        </Route>
      </Routes>
    </BuilderRapidoProvider>
  )
}
