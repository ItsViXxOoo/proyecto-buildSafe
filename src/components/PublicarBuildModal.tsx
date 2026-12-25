import { Aviso } from './Aviso'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useFocoModal } from '../lib/useFocoModal'
import { PROPOSITOS } from '../lib/social'
import { subirImagenPublicacion } from '../lib/publicaciones'
import type { BuildResumen } from '../hooks/useMisBuilds'

interface PublicarBuildModalProps {
  build: BuildResumen
  userId: string
  onCerrar: () => void
  onPublicar: (datos: { purpose: string; coverUrl: string | null }) => Promise<void>
}

const MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']
const MAX_IMAGEN = 5 * 1024 * 1024

export function PublicarBuildModal({
  build,
  userId,
  onCerrar,
  onPublicar,
}: PublicarBuildModalProps) {
  const ref = useRef<HTMLFormElement>(null)
  const [proposito, setProposito] = useState(build.build.purpose ?? '')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [portada, setPortada] = useState<string | null>(build.build.cover_url ?? null)
  const [preview, setPreview] = useState<string | null>(build.build.cover_url ?? null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useFocoModal(true, ref, () => {
    if (!guardando) onCerrar()
  })

  useEffect(() => {
    if (!preview || !preview.startsWith('blob:')) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  function elegirPortada(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    if (!MIMES.includes(file.type)) {
      setError('Formato no permitido. Usá PNG, JPG, WebP o AVIF.')
      return
    }
    if (file.size > MAX_IMAGEN) {
      setError('La portada supera los 5 MB.')
      return
    }
    setArchivo(file)
    setPreview(URL.createObjectURL(file))
  }

  function quitarPortada() {
    setArchivo(null)
    setPortada(null)
    setPreview(null)
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!proposito) {
      setError('Elegí para qué la vas a usar antes de publicar.')
      return
    }
    setGuardando(true)
    try {
      const coverUrl = archivo
        ? await subirImagenPublicacion(archivo, userId, 'build')
        : portada
      await onPublicar({ purpose: proposito, coverUrl: coverUrl ?? null })
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'No pudimos publicar el montaje. Intentá de nuevo.',
      )
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publicar-build-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget && !guardando) onCerrar()
      }}
    >
      <form
        className="modal-card perfil-modal publicar-modal"
        ref={ref}
        tabIndex={-1}
        onSubmit={enviar}
        noValidate
      >
        <div className="modal-header">
          <div>
            <h3 id="publicar-build-titulo">Publicar montaje</h3>
            <p>
              Cualquier persona podrá ver, guardar y comentar «{build.build.title}».
            </p>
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

        <div className="perfil-modal-body">
          <div className="field">
            <span className="field-label">¿Para qué la vas a usar?</span>
            <div
              className="publicar-propositos"
              role="radiogroup"
              aria-label="Propósito del montaje"
            >
              {PROPOSITOS.map((p) => {
                const activo = proposito === p.value
                return (
                  <button
                    key={p.value}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    className={`publicar-proposito${activo ? ' activo' : ''}`}
                    onClick={() => setProposito(p.value)}
                    disabled={guardando}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {p.icono}
                    </span>
                    {p.label}
                  </button>
                )
              })}
            </div>
            <p className="perfil-helper">
              Se muestra como etiqueta en el feed y ayuda a filtrar montajes.
            </p>
          </div>

          <div className="field">
            <span className="field-label">Portada (opcional)</span>
            <div className="publicar-portada">
              <div className="publicar-portada-vista">
                {preview ? (
                  <img src={preview} alt="Vista previa de la portada" />
                ) : (
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add_photo_alternate
                  </span>
                )}
              </div>
              <div className="publicar-portada-acciones">
                <label className="btn btn-ghost btn-sm publicar-file">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    upload
                  </span>
                  {preview ? 'Cambiar portada' : 'Subir portada'}
                  <input
                    type="file"
                    accept={MIMES.join(',')}
                    onChange={elegirPortada}
                    disabled={guardando}
                  />
                </label>
                {preview && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm publicar-quitar"
                    onClick={quitarPortada}
                    disabled={guardando}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      delete
                    </span>
                    Quitar
                  </button>
                )}
                <p className="perfil-helper">
                  PNG, JPG, WebP o AVIF. Máximo 5 MB. Si no subís una, usamos la
                  foto de una de tus piezas.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <Aviso tipo="error">
              {error}
            </Aviso>
          )}
        </div>

        <div className="perfil-modal-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onCerrar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? (
              <>
                <span className="material-symbols-outlined icon-spin" aria-hidden="true">
                  autorenew
                </span>
                Publicando...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined" aria-hidden="true">
                  public
                </span>
                Publicar montaje
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
