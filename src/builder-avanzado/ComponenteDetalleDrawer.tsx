import { useEffect, useMemo, useRef } from 'react'
import {
  esAvisoDeDatos,
  mensajeLegible,
  metaCategoria,
  type CategoriaSlug,
  type ComponenteCompat,
  type EstadoFila,
  type Seleccion,
  type Violacion,
} from '../lib/compat-local'
import { calcularBalance, type Escenario } from '../lib/balance'
import { clavesPorTipo, fichaTecnica } from '../lib/componente-specs'
import { TerminoTecnico } from '../components/TerminoTecnico'
import { ComponenteFoto } from './ComponenteFoto'
import { fmtPrecio } from '../lib/formato'

interface ComponenteDetalleDrawerProps {
  componente: ComponenteCompat
  categoria: CategoriaSlug
  estado: EstadoFila
  violaciones: Violacion[]
  elegido: boolean
  haySeleccion: boolean
  seleccion: Seleccion
  escenario: Escenario
  onCerrar: () => void
  onElegir: (c: ComponenteCompat) => void
  onForzar: (c: ComponenteCompat) => void
}

const fmt = fmtPrecio

const TITULO_COMPAT: Record<EstadoFila['tipo'], string> = {
  compatible: 'Compatible con tu configuración',
  seleccionado: 'Ya está en tu configuración',
  advertencia: 'Compatible con advertencias',
  'sin-datos': 'Compatible (con datos sin informar)',
  incompatible: 'No es compatible con tu configuración',
  pendiente: 'Aún no se puede validar',
}

/**
 * Panel lateral con la ficha del componente.
 *
 * No navega ni desmonta la página: la selección, los filtros y el scroll del
 * catálogo quedan intactos al cerrarlo.
 */
export function ComponenteDetalleDrawer({
  componente,
  categoria,
  estado,
  violaciones,
  elegido,
  haySeleccion,
  seleccion,
  escenario,
  onCerrar,
  onElegir,
  onForzar,
}: ComponenteDetalleDrawerProps) {
  const panelRef = useRef<HTMLElement>(null)
  const previoRef = useRef<HTMLElement | null>(null)

  const claves = useMemo(
    () => clavesPorTipo({ ...componente, tipoSlug: categoria }),
    [componente, categoria],
  )
  const ficha = useMemo(
    () => fichaTecnica({ ...componente, tipoSlug: categoria }),
    [componente, categoria],
  )

  // Vista previa del balance si se elige esta pieza. Solo tiene sentido para
  // CPU y GPU: el resto no participa del balance.
  const balancePreview = useMemo(() => {
    if (categoria !== 'cpu' && categoria !== 'gpu') return null
    return calcularBalance({ ...seleccion, [categoria]: componente }, escenario)
  }, [categoria, seleccion, componente, escenario])

  useEffect(() => {
    previoRef.current = document.activeElement as HTMLElement | null
    const overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCerrar()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ),
      )
      if (focusables.length === 0) return
      const primero = focusables[0]
      const ultimo = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflowPrevio
      previoRef.current?.focus()
    }
  }, [onCerrar])

  const incompatibles = violaciones.filter((v) => v.severity === 'error')
  const advertencias = violaciones.filter(
    (v) => v.severity === 'warning' && !esAvisoDeDatos(v),
  )
  const notas = violaciones.filter(esAvisoDeDatos)
  const cat = metaCategoria(categoria)

  return (
    <div
      className="avanzado-drawer-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
    >
      <aside
        className="avanzado-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="avanzado-drawer-titulo"
        tabIndex={-1}
        ref={panelRef}
      >
        <header className="avanzado-drawer-header">
          <div>
            <span className="avanzado-drawer-cat">
              <span className="material-symbols-outlined" aria-hidden="true">
                {cat.icono}
              </span>
              {cat.label}
            </span>
            <h2 id="avanzado-drawer-titulo">Detalle del componente</h2>
          </div>
          <button
            type="button"
            className="modal-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar detalle"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>

        <div className="avanzado-drawer-body">
          <div className="avanzado-drawer-hero">
            <ComponenteFoto
              nombre={componente.name}
              url={componente.image_url}
              slug={categoria}
              tamano="lg"
            />
          </div>

          <div className="avanzado-drawer-identidad">
            <p className="avanzado-drawer-marca">{componente.brand ?? cat.labelCorto}</p>
            <h3>{componente.name}</h3>
            <div className="avanzado-drawer-precio">
              <strong>{fmt(componente.current_price)}</strong>
              {componente.performance_tier && (
                <span className={`avanzado-tier tier-${componente.performance_tier}`}>
                  Tier {componente.performance_tier}
                </span>
              )}
            </div>
          </div>

          {balancePreview && balancePreview.estado !== 'sin-datos' && (
            <div className={`avanzado-drawer-balance ${balancePreview.estado}`}>
              <div className="avanzado-drawer-balance-top">
                <span>{elegido ? 'Balance actual' : 'Balance con esta pieza'}</span>
                <strong className={balancePreview.estado}>
                  {balancePreview.etiqueta}
                </strong>
              </div>
              <div
                className={`avanzado-balance-barra mini ${balancePreview.estado} ${balancePreview.severidad}`}
                role="img"
                aria-label={`Balance ${balancePreview.etiqueta}. ${balancePreview.detalle}`}
              >
                <span className="avanzado-balance-zona cpu" aria-hidden="true" />
                <span className="avanzado-balance-zona eq" aria-hidden="true" />
                <span className="avanzado-balance-zona gpu" aria-hidden="true" />
                {balancePreview.posicion !== null && (
                  <span
                    className="avanzado-balance-marca"
                    style={{ left: `${balancePreview.posicion * 100}%` }}
                    aria-hidden="true"
                  />
                )}
              </div>
              <p>{balancePreview.detalle}</p>
            </div>
          )}

          <div className={`avanzado-drawer-compat ${estado.tipo}`}>
            <span className="material-symbols-outlined" aria-hidden="true">
              {estado.tipo === 'incompatible'
                ? 'cancel'
                : estado.tipo === 'advertencia'
                  ? 'warning'
                  : estado.tipo === 'pendiente' || estado.tipo === 'sin-datos'
                    ? 'info'
                    : 'verified'}
            </span>
            <div>
              <strong>{TITULO_COMPAT[estado.tipo]}</strong>
              {estado.tipo === 'pendiente' && estado.detalle && <p>{estado.detalle}</p>}
              {estado.tipo !== 'pendiente' &&
                estado.tipo !== 'sin-datos' &&
                violaciones.length === 0 && (
                <p>
                  {estado.tipo === 'seleccionado'
                    ? 'Esta pieza ya está seleccionada y es compatible con tu configuración.'
                    : 'No rompe ninguna regla de compatibilidad con la selección actual.'}
                </p>
              )}
              {incompatibles.map((v, i) => (
                <p key={`e-${v.ruleId ?? 'libre'}-${i}`} className="avanzado-drawer-motivo">
                  {mensajeLegible(v.message)}
                </p>
              ))}
              {advertencias.map((v, i) => (
                <p key={`w-${v.ruleId ?? 'libre'}-${i}`} className="avanzado-drawer-motivo">
                  {mensajeLegible(v.message)}
                </p>
              ))}
              {notas.map((v, i) => (
                <p
                  key={`d-${v.ruleId ?? 'libre'}-${i}`}
                  className="avanzado-drawer-motivo dato"
                >
                  {mensajeLegible(v.message)}
                </p>
              ))}
            </div>
          </div>

          {claves.length > 0 && (
            <section className="avanzado-drawer-seccion">
              <h3>Especificaciones clave</h3>
              <div className="avanzado-drawer-claves">
                {claves.map((p) => (
                  <div key={p.etiqueta} className="avanzado-drawer-clave">
                    <span><TerminoTecnico termino={p.etiqueta} /></span>
                    <strong>{p.valor}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          {ficha.length > 0 && (
            <section className="avanzado-drawer-seccion">
              <h3>Ficha técnica</h3>
              <div className="avanzado-drawer-ficha">
                {ficha.map((p) => (
                  <div key={p.etiqueta} className="avanzado-drawer-ficha-item">
                    <span><TerminoTecnico termino={p.etiqueta} /></span>
                    <strong>{p.valor}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <footer className="avanzado-drawer-footer">
          <div className="avanzado-drawer-footer-precio">
            <span>Precio</span>
            <strong>{fmt(componente.current_price)}</strong>
          </div>
          <div className="avanzado-drawer-footer-acciones">
            {elegido ? (
              <button type="button" className="avanzado-btn avanzado-btn-exito" disabled>
                <span className="material-symbols-outlined">check_circle</span>
                Ya está en tu configuración
              </button>
            ) : estado.tipo === 'incompatible' ? (
              <button
                type="button"
                className="avanzado-btn avanzado-btn-peligro"
                onClick={() => onForzar(componente)}
              >
                <span className="material-symbols-outlined">warning</span>
                Forzar selección
              </button>
            ) : (
              <button
                type="button"
                className="avanzado-btn avanzado-btn-primario"
                onClick={() => onElegir(componente)}
              >
                <span className="material-symbols-outlined">add</span>
                {haySeleccion ? 'Cambiar por este' : 'Agregar a la configuración'}
              </button>
            )}
            <button type="button" className="avanzado-btn avanzado-btn-ghost" onClick={onCerrar}>
              Volver al catálogo
            </button>
          </div>
        </footer>
      </aside>
    </div>
  )
}
