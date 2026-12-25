import { Aviso } from '../components/Aviso'
import { useRef, useState, type FormEvent } from 'react'
import { useFocoModal } from '../lib/useFocoModal'

interface ModalTituloBuildProps {
  tituloInicial: string
  guardando: boolean
  error: string | null
  onCerrar: () => void
  onConfirmar: (titulo: string) => void
}

/**
 * En edición el título guardado puede haber quedado viejo (fecha y precio del
 * día en que se creó). Antes de actualizar pedimos confirmarlo o cambiarlo.
 */
export function ModalTituloBuild({
  tituloInicial,
  guardando,
  error,
  onCerrar,
  onConfirmar,
}: ModalTituloBuildProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [titulo, setTitulo] = useState(tituloInicial)
  const [errorLocal, setErrorLocal] = useState<string | null>(null)

  useFocoModal(true, ref, onCerrar)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const limpio = titulo.trim()
    if (limpio.length < 1) {
      setErrorLocal('El título no puede quedar vacío.')
      return
    }
    if (limpio.length > 120) {
      setErrorLocal('El título no puede superar los 120 caracteres.')
      return
    }
    setErrorLocal(null)
    onConfirmar(limpio)
  }

  const mensaje = errorLocal ?? error

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-build-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget && !guardando) onCerrar()
      }}
    >
      <div className="modal-card avanzado-modal-titulo" ref={ref} tabIndex={-1}>
        <div className="modal-header">
          <div>
            <h3 id="titulo-build-titulo">Guardar cambios</h3>
            <p>Confirmá el nombre de esta configuración.</p>
          </div>
          <button
            type="button"
            className="modal-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar"
            disabled={guardando}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="avanzado-titulo-body">
            <div className="field">
              <label htmlFor="titulo-build">Título</label>
              <input
                id="titulo-build"
                type="text"
                maxLength={120}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                disabled={guardando}
                autoFocus
              />
              <span className="helper avanzado-titulo-contador">{titulo.length}/120</span>
            </div>
            {mensaje && (
              <Aviso tipo="error">
                {mensaje}
              </Aviso>
            )}
          </div>

          <div className="avanzado-modal-footer">
            <button
              type="button"
              className="avanzado-btn avanzado-btn-ghost"
              onClick={onCerrar}
              disabled={guardando}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="avanzado-btn avanzado-btn-primario"
              disabled={guardando}
            >
              <span
                className={`material-symbols-outlined${guardando ? ' icon-spin' : ''}`}
              >
                {guardando ? 'autorenew' : 'save'}
              </span>
              {guardando ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
