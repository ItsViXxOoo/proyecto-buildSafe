import { Aviso } from '../components/Aviso'
import { AyudaContextual } from '../components/AyudaContextual'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBuilderRapido } from '../context/BuilderRapidoContext'
import { useRecomendacion } from '../hooks/useRecomendacion'
import { useBuilds } from '../hooks/useBuilds'
import { useCompatibility } from '../hooks/useCompatibility'
import { useAuth } from '../lib/auth-context'
import { fmtPrecio } from '../lib/formato'
import { esCategoria, evaluarCandidato, type Seleccion } from '../lib/compat-local'
import { ComponenteRecomendado } from './ComponenteRecomendado'
import { ModalEditarComponente } from './ModalEditarComponente'
import { PanelCompatibilidad, type CompatPart } from './PanelCompatibilidad'
import type { RecomendacionItem } from '../lib/recomendacion-core'
import {
  motivoComponente,
  PRIORIDAD_LABELS,
  RESOLUCION_LABELS,
  TIPO_INFO,
  textoRelajacion,
  USO_LABELS,
} from './contenido'

export function FinalizarStep() {
  const { state, setOverride } = useBuilderRapido()
  const navigate = useNavigate()
  const { user, showToast } = useAuth()
  const { recomendaciones, loading, error, precioTotal, alternativas, relajaciones } =
    useRecomendacion()
  const { createBuild, addComponent } = useBuilds()
  const { check: checkYGuardarCompat } = useCompatibility()

  const [guardando, setGuardando] = useState(false)
  const [guardada, setGuardada] = useState<{ id: string; title: string } | null>(null)
  const [guardarError, setGuardarError] = useState<string | null>(null)
  const [modalTipo, setModalTipo] = useState<RecomendacionItem | null>(null)

  const abrirDetalle = (id: string) =>
    navigate(`/componente/${id}?flujo=modo-rapido&volver=/builder-rapido/finalizar`)

  // Añadido desde el detalle: aplica el override pendiente y limpia la señal
  useEffect(() => {
    const pendiente = sessionStorage.getItem('modo_rapido_override')
    if (!pendiente) return
    try {
      const { slug, id } = JSON.parse(pendiente) as { slug: string; id: string }
      if (slug && id) setOverride(slug, id)
    } catch {
      /* señal inválida: se ignora */
    }
    sessionStorage.removeItem('modo_rapido_override')
  }, [setOverride])

  async function guardarBuild() {
    if (!user || !state.uso || recomendaciones.length === 0) return
    setGuardando(true)
    setGuardarError(null)
    try {
      const fecha = new Date().toLocaleDateString('es-CL', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
      const titulo = `Modo Rápido · ${USO_LABELS[state.uso]} · ${fmtPrecio(state.presupuesto ?? 0)} (${fecha})`
      const build = await createBuild({
        title: titulo,
        description: `Modo Rápido · Presupuesto ${fmtPrecio(state.presupuesto ?? 0)} · ${RESOLUCION_LABELS[state.resolucion ?? '1080p'] ?? ''} · ${PRIORIDAD_LABELS[state.detalles.prioridad]}`,
      })
      for (const rec of recomendaciones) {
        await addComponent(
          build.id,
          rec.componente.id,
          rec.componente.type_id,
          rec.componente.current_price ?? undefined,
        )
      }
      setGuardada({ id: build.id, title: titulo })
      showToast('Configuración guardada')
      // El build ya existe: si falla el guardado de resultados de
      // compatibilidad no se reporta como error (evita duplicados al reintentar).
      try {
        await checkYGuardarCompat(build.id)
      } catch {
        showToast(
          'Configuración guardada. No se pudieron registrar los resultados de compatibilidad.',
          'advertencia',
        )
      }
    } catch (e) {
      setGuardarError(e instanceof Error ? e.message : String(e))
    } finally {
      setGuardando(false)
    }
  }

  function exportar(formato: 'csv' | 'json') {
    if (recomendaciones.length === 0) return
    const fechaISO = new Date().toISOString().slice(0, 10)
    let contenido: string
    let mime: string
    let nombre: string

    if (formato === 'csv') {
      const lineas: string[] = [['tipo', 'componente', 'marca', 'precio_usd', 'tier'].join(',')]
      for (const rec of recomendaciones) {
        const nombreComp = rec.componente.name.replaceAll('"', "'")
        const marca = rec.componente.brand ?? ''
        const precio = rec.componente.current_price?.toFixed(2) ?? ''
        const tier = rec.componente.performance_tier ?? ''
        lineas.push([rec.tipo, `"${nombreComp}"`, marca, precio, tier].join(','))
      }
      lineas.push(`total,,,${precioTotal.toFixed(2)},`)
      contenido = '\uFEFF' + lineas.join('\r\n')
      mime = 'text/csv;charset=utf-8'
      nombre = `buildsafe-modo-rapido-${fechaISO}.csv`
    } else {
      const data = {
        generado: fechaISO,
        configuracion: {
          presupuesto: state.presupuesto,
          uso: state.uso,
          resolucion: state.resolucion,
          detalles: state.detalles,
        },
        precioTotal,
        componentes: recomendaciones.map((rec) => ({
          tipo: rec.tipo,
          tipoSlug: rec.tipoSlug,
          id: rec.componente.id,
          nombre: rec.componente.name,
          marca: rec.componente.brand,
          precio: rec.componente.current_price,
          tier: rec.componente.performance_tier,
        })),
      }
      contenido = JSON.stringify(data, null, 2)
      mime = 'application/json'
      nombre = `buildsafe-modo-rapido-${fechaISO}.json`
    }

    const blob = new Blob([contenido], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    a.click()
    URL.revokeObjectURL(url)
  }

  const parts: CompatPart[] = recomendaciones.map((r) => ({ id: r.componente.id, quantity: 1 }))

  function opcionesCambio(tipo: string) {
    const opciones = alternativas(tipo)
    if (!esCategoria(tipo)) return opciones

    const seleccion: Seleccion = {}
    for (const { tipoSlug, componente } of recomendaciones) {
      if (esCategoria(tipoSlug)) seleccion[tipoSlug] = componente
    }
    return opciones.filter((candidato) =>
      candidato.id === seleccion[tipo]?.id ||
      !evaluarCandidato(tipo, candidato, seleccion).some(({ severity }) => severity === 'error'),
    )
  }

  const extras = [
    state.detalles.rgb ? 'RGB' : null,
    state.detalles.wifi ? 'WiFi' : null,
    state.detalles.overclock ? 'Overclock' : null,
  ].filter((x): x is string => Boolean(x))

  const diferencia = (state.presupuesto ?? 0) - precioTotal
  const ajustes = Array.from(new Set(relajaciones.map(textoRelajacion)))

  return (
    <div className="wizard-step-content">
      <h2>Tu PC recomendada</h2>
      <p className="wizard-description">
        Esta es la configuración sugerida según tu presupuesto y el uso que seleccionaste. Puedes cambiar
        cualquier pieza y te avisamos si algo no encaja.
      </p>

      <AyudaContextual titulo="Ver las preferencias de esta recomendación">
        <div className="resumen-grid">
          <div className="resumen-item">
            <span className="resumen-label">Presupuesto</span>
            <span className="resumen-valor">
              {fmtPrecio(state.presupuesto)}
            </span>
          </div>
          <div className="resumen-item">
            <span className="resumen-label">Uso</span>
            <span className="resumen-valor">
              {state.uso ? USO_LABELS[state.uso] : '-'}
            </span>
          </div>
          <div className="resumen-item">
            <span className="resumen-label">Resolución</span>
            <span className="resumen-valor">
              {state.resolucion ? RESOLUCION_LABELS[state.resolucion] : '-'}
            </span>
          </div>
          <div className="resumen-item">
            <span className="resumen-label">Prioridad</span>
            <span className="resumen-valor">
              {PRIORIDAD_LABELS[state.detalles.prioridad]}
            </span>
          </div>
          <div className="resumen-item">
            <span className="resumen-label">Extras</span>
            <span className="resumen-valor">
              {extras.length > 0 ? extras.join(' · ') : 'Sin extras'}
            </span>
          </div>
        </div>
      </AyudaContextual>

      <div className="recomendacion-total">
        <span>Precio total estimado:</span>
        <span className="recomendacion-precio-total">
          {fmtPrecio(precioTotal)}
        </span>
      </div>

      {recomendaciones.length > 0 && state.presupuesto !== null && (
        <p
          className={`presupuesto-comparacion${diferencia < 0 ? ' presupuesto-comparacion-excedido' : ''}`}
        >
          {diferencia > 0
            ? `Te quedan ${fmtPrecio(diferencia)} del presupuesto.`
            : diferencia === 0
              ? 'Usaste todo el presupuesto.'
              : `Te pasas ${fmtPrecio(Math.abs(diferencia))} del presupuesto.`}
        </p>
      )}

      {ajustes.length > 0 && recomendaciones.length > 0 && (
        <div className="relajaciones-panel">
          <div className="relajaciones-header">
            <span className="material-symbols-outlined" aria-hidden="true">tune</span>
            <h3>Ajustes que hicimos para respetar tu presupuesto</h3>
          </div>
          <ul>
            {ajustes.map((ajuste) => (
              <li key={ajuste}>{ajuste}</li>
            ))}
          </ul>
        </div>
      )}

      {loading && (
        <div
          className="recomendaciones-grid recomendaciones-skeleton"
          aria-busy="true"
          aria-label="Generando recomendaciones"
        >
          {[0, 1, 2, 3].map((i) => (
            <div className="recomendacion-skeleton-card" key={i}>
              <div className="recomendacion-skeleton-header">
                <div className="skeleton recomendacion-skeleton-tipo" />
                <div className="skeleton recomendacion-skeleton-precio" />
              </div>
              <div className="recomendacion-skeleton-body">
                <div className="skeleton recomendacion-skeleton-foto" />
                <div className="recomendacion-skeleton-texto">
                  <div className="skeleton recomendacion-skeleton-nombre" />
                  <div className="skeleton recomendacion-skeleton-marca" />
                  <div className="skeleton recomendacion-skeleton-tier" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="recomendacion-error" role="alert">
          <span className="material-symbols-outlined">error</span>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && recomendaciones.length === 0 && (
        <div className="recomendacion-vacia">
          <span className="material-symbols-outlined">search_off</span>
          <p>No encontramos componentes que coincidan con tu configuración.</p>
        </div>
      )}

      {!loading && !error && recomendaciones.length > 0 && (
        <div className="recomendaciones-grid">
          {recomendaciones.map((rec) => (
            <ComponenteRecomendado
              key={`${rec.tipoSlug}-${rec.componente.id}`}
              componente={rec.componente}
              tipo={rec.tipoSlug}
              editado={state.overrides[rec.tipoSlug] === rec.componente.id}
              motivo={motivoComponente(rec.tipoSlug, state.uso)}
              onEditar={() => setModalTipo(rec)}
              onAbrirDetalle={() => abrirDetalle(rec.componente.id)}
            />
          ))}
        </div>
      )}

      {recomendaciones.length > 0 && <PanelCompatibilidad parts={parts} />}

      {recomendaciones.length > 0 && (
        <div className="finalizar-toolbar">
          <button
            type="button"
            className="finalizar-boton finalizar-boton-primario"
            onClick={guardarBuild}
            disabled={guardando || !user}
          >
            <span className={`material-symbols-outlined${guardando ? ' icon-spin' : ''}`} aria-hidden="true">
              {guardando ? 'autorenew' : 'save'}
            </span>
            {guardando ? 'Guardando...' : 'Guardar mi PC'}
          </button>
          {!user && <span className="finalizar-login-hint">Inicia sesión para guardar tu PC</span>}
          <button
            type="button"
            className="finalizar-boton"
            onClick={() => exportar('csv')}
            title="Archivo compatible con Excel"
          >
            <span className="material-symbols-outlined" aria-hidden="true">table_view</span>
            Descargar lista (CSV)
          </button>
          <button
            type="button"
            className="finalizar-boton"
            onClick={() => exportar('json')}
            title="Archivo de datos para uso técnico"
          >
            <span className="material-symbols-outlined" aria-hidden="true">data_object</span>
            Descargar datos (JSON)
          </button>
        </div>
      )}

      {guardada && (
        <Aviso tipo="exito" titulo="Configuración guardada en tu perfil" anunciar={false}>
          {guardada.title}
        </Aviso>
      )}

      {guardarError && (
        <Aviso tipo="error" titulo="No pudimos guardar la configuración">
          {guardarError}
        </Aviso>
      )}

      {modalTipo && (
        <ModalEditarComponente
          tipoSlug={modalTipo.tipoSlug}
          tipoLabel={TIPO_INFO[modalTipo.tipoSlug]?.label ?? modalTipo.tipo}
          componenteActualId={modalTipo.componente.id}
          alternativas={opcionesCambio(modalTipo.tipoSlug)}
          onElegir={(id) => {
            setOverride(modalTipo.tipoSlug, id)
            setModalTipo(null)
          }}
          onCerrar={() => setModalTipo(null)}
          onVerDetalle={abrirDetalle}
        />
      )}
    </div>
  )
}
