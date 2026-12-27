import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useBuilderRapido } from '../context/BuilderRapidoContext'
import { GlosarioModal } from '../builder-rapido/GlosarioModal'
import { ResumenElecciones } from '../builder-rapido/ResumenElecciones'
import { AyudaContextual } from './AyudaContextual'
import { CabeceraPagina } from './CabeceraPagina'
import { IconoInterfaz } from './IconoInterfaz'
import { NavegacionModos } from './NavegacionModos'

const PASOS = [
  { path: 'presupuesto', label: 'Presupuesto', icon: 'payments' },
  { path: 'uso', label: 'Uso', icon: 'grid_view' },
  { path: 'resolucion', label: 'Monitor', icon: 'desktop_windows' },
  { path: 'detalles', label: 'Extras', icon: 'tune' },
  { path: 'finalizar', label: 'Resultado', icon: 'check_circle' },
] as const

const SIGUIENTE = ['Elegir el uso', 'Elegir el monitor', 'Personalizar', 'Ver mi recomendación']

const PASOS_REQUISITOS: Record<string, (state: ReturnType<typeof useBuilderRapido>['state']) => boolean> = {
  presupuesto: (s) => s.presupuesto !== null,
  uso: (s) => s.presupuesto !== null,
  resolucion: (s) => s.presupuesto !== null && s.uso !== null,
  detalles: (s) => s.presupuesto !== null && s.uso !== null && s.resolucion !== null,
  finalizar: (s) =>
    s.presupuesto !== null && s.uso !== null && s.resolucion !== null,
}

function WizardContent() {
  const { state } = useBuilderRapido()
  const location = useLocation()
  const navigate = useNavigate()
  const [glosarioAbierto, setGlosarioAbierto] = useState(false)

  // Registrar el paso actual para que el detalle de componente
  // pueda volver a donde el usuario estaba (fallback sin ?volver=)
  useEffect(() => {
    sessionStorage.setItem('modo_rapido_ruta', location.pathname)
  }, [location.pathname])

  const currentIndex = PASOS.findIndex(
    (p) => location.pathname.endsWith(p.path),
  )
  const destinoPendiente = state.presupuesto === null
    ? 'presupuesto'
    : state.uso === null
      ? 'uso'
      : state.resolucion === null ? 'resolucion' : 'finalizar'

  if (currentIndex === -1) {
    return <Navigate to={destinoPendiente} replace />
  }

  const pasoActual = PASOS[currentIndex]
  if (!PASOS_REQUISITOS[pasoActual.path](state) && pasoActual.path !== destinoPendiente) {
    return <Navigate to={`/builder-rapido/${destinoPendiente}`} replace />
  }

  return (
    <div className="builder-rapido-wizard">
      <CabeceraPagina
        titulo="Modo Rápido"
        descripcion="Cuéntanos qué necesitas y revisa una configuración sugerida para tu presupuesto."
        icono="bolt"
      />
      <NavegacionModos />
      <div className="wizard-stepper" role="navigation" aria-label="Progreso de la configuración">
        {PASOS.map((paso, i) => {
          const isCompleted = i < currentIndex
          const isCurrent = i === currentIndex
          const isReachable = i === 0 || (PASOS_REQUISITOS[paso.path]?.(state) ?? false)

          return (
            <button
              key={paso.path}
              type="button"
              className={`wizard-step ${isCurrent ? 'current' : ''} ${isCompleted ? 'completed' : ''} ${!isReachable ? 'locked' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              disabled={isCurrent || !isReachable}
              onClick={() => navigate(paso.path)}
            >
              <span className="wizard-step-icon">
                <IconoInterfaz nombre={isCompleted ? 'check' : paso.icon} />
              </span>
              <span className="wizard-step-label">{paso.label}</span>
              {i < PASOS.length - 1 && (
                <span className={`wizard-step-connector ${isCompleted ? 'completed' : ''}`} aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>

      <div className="wizard-utilidades">
        <span className="wizard-paso-actual">Paso {currentIndex + 1} de {PASOS.length}</span>
        <button
          type="button"
          className="wizard-glosario"
          onClick={() => setGlosarioAbierto(true)}
        >
          <IconoInterfaz nombre="menu_book" />
          Glosario
        </button>
      </div>

      <div className="wizard-content">
        <Outlet />
      </div>

      <div className="wizard-nav">
        {currentIndex > 0 && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => navigate(PASOS[currentIndex - 1].path)}
          >
            <IconoInterfaz nombre="arrow_back" />
            Atrás
          </button>
        )}
        {currentIndex < PASOS.length - 1 && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!PASOS_REQUISITOS[PASOS[currentIndex + 1].path]?.(state)}
            onClick={() => navigate(PASOS[currentIndex + 1].path)}
          >
            {SIGUIENTE[currentIndex]}
            <IconoInterfaz nombre="arrow_forward" />
          </button>
        )}
      </div>

      {currentIndex > 0 && currentIndex < PASOS.length - 1 && (
        <div className="wizard-respuestas">
          <AyudaContextual titulo="Ver mis respuestas">
            <ResumenElecciones />
          </AyudaContextual>
        </div>
      )}

      {glosarioAbierto && (
        <GlosarioModal onCerrar={() => setGlosarioAbierto(false)} />
      )}
    </div>
  )
}

export function BuilderRapidoWizard() {
  return <WizardContent />
}
