import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useFocoModal } from '../lib/useFocoModal'
import { iniciales } from '../lib/iniciales'
import type { DatosPerfil, Perfil } from '../hooks/usePerfil'

interface EditarPerfilModalProps {
  perfil: Perfil
  guardando: boolean
  error: string | null
  onCerrar: () => void
  onGuardar: (datos: DatosPerfil, archivo: File | null) => void
}

const MAX_AVATAR = 5 * 1024 * 1024
const MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']

export function EditarPerfilModal({
  perfil,
  guardando,
  error,
  onCerrar,
  onGuardar,
}: EditarPerfilModalProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [fullName, setFullName] = useState(perfil.full_name ?? '')
  const [username, setUsername] = useState(perfil.username)
  const [bio, setBio] = useState(perfil.bio ?? '')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(perfil.avatar_url)
  const urlTemporal = useRef<string | null>(null)
  const [errorLocal, setErrorLocal] = useState<string | null>(null)

  useFocoModal(true, ref, onCerrar)

  useEffect(() => {
    return () => {
      if (urlTemporal.current) URL.revokeObjectURL(urlTemporal.current)
    }
  }, [])

  function elegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!MIMES.includes(file.type)) {
      setErrorLocal('Formato no permitido. Usa PNG, JPG, WebP o AVIF.')
      return
    }
    if (file.size > MAX_AVATAR) {
      setErrorLocal('La imagen supera los 5 MB.')
      return
    }
    if (urlTemporal.current) URL.revokeObjectURL(urlTemporal.current)
    const url = URL.createObjectURL(file)
    urlTemporal.current = url
    setPreview(url)
    setErrorLocal(null)
    setArchivo(file)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorLocal(null)

    const nombre = fullName.trim()
    if (nombre.length < 2) {
      setErrorLocal('Ingresá tu nombre (mínimo 2 caracteres).')
      return
    }
    if (nombre.length > 80) {
      setErrorLocal('El nombre no puede superar los 80 caracteres.')
      return
    }
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username.trim())) {
      setErrorLocal(
        'El username debe tener entre 3 y 30 caracteres (letras, números o guiones bajos).',
      )
      return
    }
    if (bio.trim().length > 280) {
      setErrorLocal('La bio no puede superar los 280 caracteres.')
      return
    }

    onGuardar({ full_name: nombre, username: username.trim(), bio: bio.trim() }, archivo)
  }

  const mensaje = errorLocal ?? error

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editar-perfil-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget && !guardando) onCerrar()
      }}
    >
      <div className="modal-card perfil-modal" ref={ref} tabIndex={-1}>
        <div className="modal-header">
          <div>
            <h3 id="editar-perfil-titulo">Editar perfil</h3>
            <p>Estos datos se muestran en tu perfil y en el Header.</p>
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
          <div className="perfil-modal-body">
            <div className="perfil-modal-avatar">
              <span className="perfil-modal-avatar-foto">
                {preview ? (
                  <img src={preview} alt="Foto de perfil" />
                ) : (
                  <span>{iniciales(fullName, perfil.username)}</span>
                )}
              </span>
              <div>
                <label className="btn btn-ghost btn-sm perfil-file-label">
                  <span className="material-symbols-outlined">photo_camera</span>
                  Cambiar foto
                  <input
                    type="file"
                    accept={MIMES.join(',')}
                    onChange={elegirArchivo}
                    disabled={guardando}
                  />
                </label>
                <p className="perfil-helper">PNG, JPG, WebP o AVIF. Máximo 5 MB.</p>
              </div>
            </div>

            <div className="field">
              <label htmlFor="perfil-nombre">Nombre</label>
              <input
                id="perfil-nombre"
                type="text"
                autoComplete="name"
                maxLength={80}
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={guardando}
              />
            </div>

            <div className="field">
              <label htmlFor="perfil-username">Nombre de usuario</label>
              <input
                id="perfil-username"
                type="text"
                autoComplete="username"
                maxLength={30}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={guardando}
              />
              <span className="helper">3 a 30 caracteres: letras, números o guiones bajos.</span>
            </div>

            <div className="field">
              <label htmlFor="perfil-bio">Bio</label>
              <textarea
                id="perfil-bio"
                rows={4}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Contá qué buscás en tu próxima PC, qué armaste o qué te gusta del hardware."
                disabled={guardando}
              />
              <span className="helper perfil-contador">{bio.length}/280</span>
            </div>

            {mensaje && (
              <div className="form-error" role="alert">
                {mensaje}
              </div>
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
                  <span className="material-symbols-outlined icon-spin">autorenew</span>
                  Guardando...
                </>
              ) : (
                'Guardar cambios'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
