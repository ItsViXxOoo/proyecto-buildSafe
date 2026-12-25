import { Aviso } from './Aviso'
import { useId, useRef, type ReactNode } from 'react'
import { useFocoModal } from '../lib/useFocoModal'

interface ConfirmDialogProps {
  titulo: string
  descripcion: ReactNode
  confirmarLabel?: string
  cancelarLabel?: string
  peligro?: boolean
  ocupado?: boolean
  error?: string | null
  onConfirmar: () => void
  onCancelar: () => void
}

export function ConfirmDialog({
  titulo,
  descripcion,
  confirmarLabel = 'Confirmar',
  cancelarLabel = 'Cancelar',
  peligro = false,
  ocupado = false,
  error = null,
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDivElement>(null)
  const tituloId = useId()

  useFocoModal(true, ref, () => {
    if (!ocupado) onCancelar()
  })

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={tituloId}
      onClick={(e) => {
        if (e.target === e.currentTarget && !ocupado) onCancelar()
      }}
    >
      <div className="modal-card confirm-dialog" ref={ref} tabIndex={-1}>
        <div className="modal-header">
          <div>
            <h3 id={tituloId}>{titulo}</h3>
          </div>
          <button
            type="button"
            className="modal-cerrar"
            onClick={onCancelar}
            aria-label="Cerrar"
            disabled={ocupado}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="confirm-dialog-body">
          <p>{descripcion}</p>
          {error && (
            <Aviso tipo="error">
              {error}
            </Aviso>
          )}
        </div>
        <div className="confirm-dialog-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onCancelar}
            disabled={ocupado}
          >
            {cancelarLabel}
          </button>
          <button
            type="button"
            className={`btn ${peligro ? 'perfil-btn-peligro' : 'btn-primary'}`}
            onClick={onConfirmar}
            disabled={ocupado}
          >
            {ocupado ? (
              <>
                <span className="material-symbols-outlined icon-spin" aria-hidden="true">
                  autorenew
                </span>
                Procesando...
              </>
            ) : (
              confirmarLabel
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
