import { Aviso } from '../components/Aviso'
import { TerminoTecnico } from '../components/TerminoTecnico'
import { Link } from 'react-router-dom'
import {
  metaCategoria,
  type CargaPsu,
  type CategoriaSlug,
  type EstadoSlot,
  type Seleccion,
} from '../lib/compat-local'
import {
  ESCENARIOS,
  type Balance,
  type Escenario,
  type MejoraSugerida,
} from '../lib/balance'
import { ComponenteFoto } from './ComponenteFoto'
import { ORDEN_RECOMENDADO } from './restricciones'
import { fmtPrecio } from '../lib/formato'

interface ResumenMontajeProps {
  seleccion: Seleccion
  estados: Record<CategoriaSlug, EstadoSlot>
  faltantes: readonly CategoriaSlug[]
  total: number
  totalSeleccionados: number
  consumo: number
  wattsSugeridos: number
  carga: CargaPsu | null
  balance: Balance
  escenario: Escenario
  mejora: MejoraSugerida | null
  onEscenario: (escenario: Escenario) => void
  badge: { clase: string; texto: string }
  validando: boolean
  completo: boolean
  /** Avisos por datos que el catálogo no informa (no son advertencias reales). */
  datosSinInformar: number
  /** El RPC falló y se está usando el motor local. */
  rpcFallo: boolean
  puedeGuardar: boolean
  guardando: boolean
  logueado: boolean
  guardada: { id: string; title: string } | null
  guardarError: string | null
  /** La build se está editando (?build=): se actualiza, no se duplica. */
  editando: boolean
  onVerDetalles: () => void
  onQuitar: (slug: CategoriaSlug) => void
  onIrCategoria: (slug: CategoriaSlug) => void
  onValidar: () => void
  onGuardar: () => void
  onNuevaBuild: () => void
}

const fmt = fmtPrecio

/** Diferencia de precio de una mejora, en palabras (no lleva signo suelto). */
function textoDelta(delta: number): string {
  if (delta === 0) return 'mismo precio'
  if (delta < 0) return `ahorras ${fmt(Math.abs(delta))}`
  return `+ ${fmt(delta)}`
}

const ICONO_BADGE: Record<string, string> = {
  ok: 'verified',
  error: 'cancel',
  warning: 'warning',
  incompleto: 'pending',
  validando: 'autorenew',
}

const TEXTO_VACIO: Record<CategoriaSlug, string> = {
  cpu: 'Elige el procesador',
  motherboard: 'Elige la placa madre',
  ram: 'Elige la memoria RAM',
  gpu: 'Elige la tarjeta gráfica',
  storage: 'Elige el almacenamiento',
  case: 'Elige el gabinete',
  psu: 'Elige la fuente',
  cooler: 'Elige la refrigeración',
}

export function ResumenMontaje({
  seleccion,
  estados,
  faltantes,
  total,
  totalSeleccionados,
  consumo,
  wattsSugeridos,
  carga,
  balance,
  escenario,
  mejora,
  onEscenario,
  badge,
  validando,
  completo,
  datosSinInformar,
  rpcFallo,
  puedeGuardar,
  guardando,
  logueado,
  guardada,
  guardarError,
  editando,
  onVerDetalles,
  onQuitar,
  onIrCategoria,
  onValidar,
  onGuardar,
  onNuevaBuild,
}: ResumenMontajeProps) {
  const esencialesListos = 4 - faltantes.length
  const progreso = Math.round((totalSeleccionados / ORDEN_RECOMENDADO.length) * 100)

  return (
    <aside className="avanzado-resumen" aria-label="Resumen del montaje">
      <div className="avanzado-resumen-card">
        <div className="avanzado-resumen-header">
          <div className="avanzado-resumen-titulo">
            <h2>Resumen de Montaje</h2>
            <span className={`avanzado-resumen-badge ${badge.clase}`}>
              <span
                className={`material-symbols-outlined${
                  badge.clase === 'validando' ? ' icon-spin' : ''
                }`}
              >
                {ICONO_BADGE[badge.clase] ?? 'pending'}
              </span>
              {badge.texto}
            </span>
          </div>

          <div className="avanzado-progreso">
            <div className="avanzado-progreso-top">
              <span>
                {totalSeleccionados} de {ORDEN_RECOMENDADO.length} piezas
              </span>
              <span>
                {esencialesListos} de 4 esenciales
              </span>
            </div>
            <div
              className="avanzado-progreso-barra"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progreso}
              aria-label="Progreso del montaje"
            >
              <span style={{ width: `${progreso}%` }} />
            </div>
          </div>
        </div>

        <button type="button" className="avanzado-ver-detalles" onClick={onVerDetalles}>
          Ver detalles de compatibilidad
          <span className="material-symbols-outlined">chevron_right</span>
        </button>

        <div className="avanzado-metricas avanzado-metricas-grid">
          <div className="avanzado-metrica-card">
            <span className="material-symbols-outlined" aria-hidden="true">
              bolt
            </span>
            <strong>{consumo > 0 ? `${consumo} W` : '—'}</strong>
            <small><TerminoTecnico termino="Consumo estimado" /></small>
          </div>
          <div className="avanzado-metrica-card">
            <span className="material-symbols-outlined" aria-hidden="true">
              power
            </span>
            <strong>{wattsSugeridos > 0 ? `${wattsSugeridos} W` : '—'}</strong>
            <small><TerminoTecnico termino="Fuente sugerida" /></small>
          </div>
        </div>

        <section className="avanzado-balance" aria-labelledby="avanzado-balance-titulo">
          <div className="avanzado-balance-top">
            <h3 id="avanzado-balance-titulo"><TerminoTecnico termino="Balance CPU–GPU" /></h3>
            <div
              className="avanzado-balance-chips"
              role="group"
              aria-label="Escenario de uso"
            >
              {ESCENARIOS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className={`avanzado-balance-chip${
                    e.id === escenario ? ' activo' : ''
                  }`}
                  aria-pressed={e.id === escenario}
                  title={e.descripcion}
                  onClick={() => onEscenario(e.id)}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          {balance.estado === 'sin-datos' ? (
            <p className="avanzado-balance-vacio">
              <span className="material-symbols-outlined" aria-hidden="true">
                info
              </span>
              Elige una CPU y una GPU para ver si el equipo está equilibrado.
            </p>
          ) : (
            <>
              <div
                className={`avanzado-balance-barra ${balance.estado} ${balance.severidad}`}
                role="img"
                aria-label={`Balance ${balance.etiqueta}. ${balance.detalle}`}
              >
                <span className="avanzado-balance-zona cpu" aria-hidden="true" />
                <span className="avanzado-balance-zona eq" aria-hidden="true" />
                <span className="avanzado-balance-zona gpu" aria-hidden="true" />
                {balance.posicion !== null && (
                  <span
                    className="avanzado-balance-marca"
                    style={{ left: `${balance.posicion * 100}%` }}
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="avanzado-balance-escala" aria-hidden="true">
                <span>CPU</span>
                <span>Equilibrado</span>
                <span>GPU</span>
              </div>
              <p className="avanzado-balance-veredicto">
                <strong className={balance.estado}>{balance.etiqueta}</strong>
                <span>{balance.detalle}</span>
              </p>
              {mejora && (
                <p className="avanzado-balance-mejora">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    upgrade
                  </span>
                  <span>
                    Mejorar primero: <strong>{mejora.componente.name}</strong> ·{' '}
                    {fmt(mejora.componente.current_price)}{' '}
                    <em>({textoDelta(mejora.deltaPrecio)})</em>
                  </span>
                </p>
              )}
            </>
          )}
        </section>

        {carga && (
          <div className="avanzado-carga">
            <div className="avanzado-carga-top">
              <span>Carga de la fuente</span>
              <strong className={carga.tipo}>{carga.porcentaje}%</strong>
            </div>
            <div className="avanzado-carga-barra">
              <span
                className={carga.tipo}
                style={{ width: `${Math.min(100, carga.porcentaje)}%` }}
              />
            </div>
            <small className={carga.tipo}>{carga.etiqueta}</small>
          </div>
        )}

        <p
          className={`avanzado-hint${
            completo && badge.clase === 'ok' ? ' ok' : ''
          }`}
        >
          {faltantes.length > 0
            ? `Faltan ${faltantes.length} pieza${
                faltantes.length > 1 ? 's' : ''
              } esencial${faltantes.length > 1 ? 'es' : ''} para validar el montaje.`
            : badge.clase === 'error'
              ? 'Hay incompatibilidades: revisa los puntos marcados antes de guardar.'
              : badge.clase === 'warning'
                ? 'Las piezas son compatibles. Revisa las advertencias antes de comprar.'
                : 'Todas las piezas seleccionadas son compatibles.'}
        </p>

        {datosSinInformar > 0 && (
          <p className="avanzado-hint dato">
            <span className="material-symbols-outlined" aria-hidden="true">
              info
            </span>
            {datosSinInformar} dato{datosSinInformar > 1 ? 's' : ''} sin informar en el
            catálogo. No afecta la compatibilidad: el motor no puede comprobar esa medida.
          </p>
        )}

        {rpcFallo && (
          <p className="avanzado-hint nota">
            <span className="material-symbols-outlined" aria-hidden="true">
              cloud_off
            </span>
            Validación aproximada con el motor local: no hubo conexión con el servidor.
          </p>
        )}

        <div className="avanzado-slots">
          {ORDEN_RECOMENDADO.map((slug) => {
            const comp = seleccion[slug]
            const estado = estados[slug]
            const cat = metaCategoria(slug)
            const conProblema =
              estado.tipo === 'error' ||
              estado.tipo === 'advertencia' ||
              estado.tipo === 'sin-datos'

            return (
              <div
                key={slug}
                className={`avanzado-slot ${comp ? `con-pieza ${estado.tipo}` : 'vacio'}`}
              >
                {comp ? (
                  <ComponenteFoto
                    nombre={comp.name}
                    url={comp.image_url}
                    slug={slug}
                    tamano="sm"
                  />
                ) : (
                  <span className="avanzado-slot-icono material-symbols-outlined" aria-hidden="true">
                    {cat.icono}
                  </span>
                )}

                <div className="avanzado-slot-cuerpo">
                  <button
                    type="button"
                    className="avanzado-slot-titulo"
                    onClick={() => onIrCategoria(slug)}
                  >
                    <span className="avanzado-slot-cat">
                      {cat.labelCorto}
                      {estado.esencial && <span className="avanzado-slot-esencial">esencial</span>}
                    </span>
                    <span className="avanzado-slot-nombre">
                      {comp ? comp.name : TEXTO_VACIO[slug]}
                    </span>
                  </button>

                  {conProblema && estado.detalle && (
                    <p className={`avanzado-slot-motivo ${estado.tipo}`} title={estado.detalle}>
                      {estado.detalle}
                    </p>
                  )}

                  {estado.tipo === 'error' && (
                    <button
                      type="button"
                      className="avanzado-slot-resolver"
                      onClick={() => onIrCategoria(slug)}
                    >
                      Resolver
                      <span className="material-symbols-outlined">arrow_forward</span>
                    </button>
                  )}
                </div>

                {comp ? (
                  <div className="avanzado-slot-final">
                    <span className="avanzado-slot-precio">{fmt(comp.current_price)}</span>
                    <button
                      type="button"
                      className="avanzado-seleccion-quitar"
                      aria-label={`Quitar ${cat.labelCorto}`}
                      onClick={() => onQuitar(slug)}
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="avanzado-slot-add"
                    aria-label={`Añadir ${cat.labelCorto}`}
                    onClick={() => onIrCategoria(slug)}
                  >
                    <span className="material-symbols-outlined">add</span>
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <div className="avanzado-total">
          <span>Precio Total</span>
          <strong>{fmt(total)}</strong>
        </div>

        <div className="avanzado-acciones">
          <button
            type="button"
            className="avanzado-btn avanzado-btn-outline"
            onClick={onValidar}
            disabled={validando}
          >
            <span className={`material-symbols-outlined${validando ? ' icon-spin' : ''}`}>
              {validando ? 'autorenew' : 'fact_check'}
            </span>
            {validando ? 'Validando...' : 'Validar compatibilidad'}
          </button>
          <button
            type="button"
            className="avanzado-btn avanzado-btn-primario"
            onClick={onGuardar}
            disabled={guardando || !logueado || !puedeGuardar}
          >
            <span className={`material-symbols-outlined${guardando ? ' icon-spin' : ''}`}>
              {guardando ? 'autorenew' : 'save'}
            </span>
            {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Guardar configuración'}
          </button>
          {!logueado && (
            <p className="avanzado-login-hint">
              <Link to="/login">Inicia sesión</Link> para guardar tu configuración.
            </p>
          )}
        </div>

        {guardada && (
          <Aviso
            tipo="exito"
            titulo={editando ? 'Configuración actualizada' : 'Configuración guardada'}
            anunciar={false}
          >
            <div>{guardada.title}</div>
            {editando ? (
              <Link to="/perfil" className="avanzado-link">
                Volver a mi perfil
              </Link>
            ) : (
              <button type="button" className="avanzado-link" onClick={onNuevaBuild}>
                Empezar otra configuración
              </button>
            )}
          </Aviso>
        )}

        {guardarError && (
          <Aviso tipo="error" titulo="No pudimos guardar la configuración">
            {guardarError}
          </Aviso>
        )}
      </div>
    </aside>
  )
}
