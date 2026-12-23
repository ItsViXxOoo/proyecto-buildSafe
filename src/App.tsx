import { lazy, Suspense } from 'react'
import { Outlet, Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { useAuth } from './lib/auth-context'
import { BuilderRapidoProvider } from './context/BuilderRapidoContext'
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
import { EnConstruccionPage } from './pages/EnConstruccionPage'
import { PageSkeleton } from './components/PageSkeleton'
import './App.css'
import './components/chrome.css'
import './pages/pages.css'
import './pages/detalle-componente.css'
import './pages/perfil.css'
import './builder-rapido/builder-rapido.css'
import './builder-avanzado/builder-avanzado.css'

// La landing usa motion + lucide + Tailwind; se carga en su propio chunk para
// que el resto de la app no pague ese peso.
const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
)

// Login y Registro comparten el CSS de Tailwind con la landing (y el chunk de
// auth.css): también se cargan de forma diferida para no meter ese CSS en el
// resto de las rutas.
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)

const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)

function Layout() {
  const { loading } = useAuth()

  return (
    <>
      <Header />
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido
      </a>
      <main id="contenido-principal" tabIndex={-1}>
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
      <Routes>
        <Route element={<Layout />}>
          <Route
            path="/"
            element={
              <Suspense fallback={<PageSkeleton />}>
                <HomePage />
              </Suspense>
            }
          />
          <Route
            path="/login"
            element={
              <Suspense fallback={<PageSkeleton />}>
                <LoginPage />
              </Suspense>
            }
          />
          <Route
            path="/registro"
            element={
              <Suspense fallback={<PageSkeleton />}>
                <RegisterPage />
              </Suspense>
            }
          />
          <Route path="/builder" element={<BuilderInfoPage />} />
          <Route path="/builder-avanzado" element={<BuilderAvanzadoPage />} />
          <Route path="/perfil" element={<PerfilPage />} />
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
          <Route path="/montajes" element={<EnConstruccionPage seccion="montajes" />} />
          <Route path="/guias" element={<EnConstruccionPage seccion="guias" />} />
          <Route path="/comparador" element={<EnConstruccionPage seccion="comparador" />} />
          <Route path="/simulador" element={<EnConstruccionPage seccion="simulador" />} />
          <Route path="*" element={<EnConstruccionPage />} />
        </Route>
      </Routes>
    </BuilderRapidoProvider>
  )
}
