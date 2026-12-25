import { useEffect, useState } from 'react'
import { useCompatibility } from '../hooks/useCompatibility'
import { esAvisoDeDatosTexto, mensajeLegible } from '../lib/compat-local'

export type CompatPart = { id: string; quantity?: number }

type CheckRow = {
  message: string
  rule_id: string | null
  severity: string
}

/**
 * Panel de compatibilidad en vivo (Modo Rápido): valida la combinación actual
 * contra el motor SQL vía `preview_build_compatibility`, sin persistir nada.
 */
export function PanelCompatibilidad({ parts }: { parts: CompatPart[] }) {
  const { preview, checking, error } = useCompatibility()
  const [resultados, setResultados] = useState<CheckRow[]>([])

  const clave = parts.map((p) => `${p.id}:${p.quantity ?? 1}`).join('|')

  useEffect(() => {
    if (parts.length === 0) {
      setResultados([])
      return
    }
    let stale = false
    preview(parts)
      .then((rows) => {
        if (!stale) setResultados(rows)
      })
      .catch(() => {
        if (!stale) setResultados([])
      })
    return () => {
      stale = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])

  // Los avisos por datos que el catálogo no informa no son advertencias de
  // compatibilidad: se muestran aparte y no cuentan en el resumen.
  const errores = resultados.filter((r) => r.severity === 'error')
  const advertencias = resultados.filter(
    (r) => r.severity === 'warning' && !esAvisoDeDatosTexto(r.message),
  )
  const notas = resultados.filter((r) => esAvisoDeDatosTexto(r.message))
  const totalAvisos = errores.length + advertencias.length

  return (
    <div className="compat-panel">
      <div className="compat-panel-header">
        <span className="material-symbols-outlined">fact_check</span>
        <h3>¿Todo encaja?</h3>
        {checking && (
          <span className="material-symbols-outlined compat-chequeando">autorenew</span>
        )}
      </div>

      {checking && (
        <p className="compat-revisando">Revisando que todas las piezas encajen…</p>
      )}

      {error && (
        <div className="compat-row-warning" role="alert">
          <span className="material-symbols-outlined">warning</span>
          <p>No pudimos validar la compatibilidad en este momento.</p>
        </div>
      )}

      {!checking && !error && errores.length === 0 && advertencias.length === 0 && (
        <div className="compat-ok">
          <span className="material-symbols-outlined">check_circle</span>
          <p>Sí, estas piezas son compatibles entre sí.</p>
        </div>
      )}

      {errores.map((r, i) => (
        <div key={`e${i}`} className="compat-row-error">
          <span className="material-symbols-outlined">error</span>
          <p>{mensajeLegible(r.message)}</p>
        </div>
      ))}

      {advertencias.map((r, i) => (
        <div key={`w${i}`} className="compat-row-warning">
          <span className="material-symbols-outlined">warning</span>
          <p>{mensajeLegible(r.message)}</p>
        </div>
      ))}

      {notas.map((r, i) => (
        <div key={`d${i}`} className="compat-row-dato">
          <span className="material-symbols-outlined">info</span>
          <p>{mensajeLegible(r.message)}</p>
        </div>
      ))}

      {(notas.length > 0 || (!error && resultados.length > 0)) && (
        <p className="compat-resumen">
          {totalAvisos > 0
            ? `${totalAvisos} cosa${totalAvisos !== 1 ? 's' : ''} para revisar · ${
                errores.length > 0
                  ? 'corregí los errores antes de guardar.'
                  : 'la PC funciona, pero revisá los avisos.'
              }`
            : 'Todo en orden.'}
          {notas.length > 0 &&
            ` ${notas.length} dato${notas.length !== 1 ? 's' : ''} que el catálogo no informa.`}
        </p>
      )}
    </div>
  )
}
