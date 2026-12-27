import { Aviso } from '../components/Aviso'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useFocoModal } from '../lib/useFocoModal'
import { iniciales } from '../lib/iniciales'
import { TIPOS_AVATAR, validarArchivoAvatar } from '../lib/avatar'
import { normalizarRedPerfil, REDES_PERFIL, type CampoRedPerfil, type RedesPerfil } from '../lib/redesPerfil'
import type { DatosPerfil, Perfil } from '../hooks/usePerfil'

interface EditarPerfilModalProps {
  perfil: Perfil
  guardando: boolean
  error: string | null
  onCerrar: () => void
  onGuardar: (datos: DatosPerfil, archivo: File | null) => void
}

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
  const [redes, setRedes] = useState({
    instagram_url: perfil.instagram_url ?? '',
    tiktok_url: perfil.tiktok_url ?? '',
    youtube_url: perfil.youtube_url ?? '',
    x_url: perfil.x_url ?? '',
  })
  const [redInvalida, setRedInvalida] = useState<CampoRedPerfil | null>(null)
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
    const problema = validarArchivoAvatar(file)
    if (problema) {
      setErrorLocal(problema)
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
    setRedInvalida(null)

    const nombre = fullName.trim()
    if (nombre.length < 2) {
      setErrorLocal('Ingresa tu nombre (mínimo 2 caracteres).')
      return
    }
    if (nombre.length > 80) {
      setErrorLocal('El nombre no puede superar los 80 caracteres.')
      return
    }
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username.trim())) {
      setErrorLocal(
        'El nombre de usuario debe tener entre 3 y 30 caracteres y solo puede incluir letras, números y guiones bajos.',
      )
      return
    }
    if (bio.trim().length > 280) {
      setErrorLocal('La descripción no puede superar los 280 caracteres.')
      return
    }

    const enlaces: RedesPerfil = { instagram_url: null, tiktok_url: null, youtube_url: null, x_url: null }
    for (const { campo } of REDES_PERFIL) {
      const valor = redes[campo].trim()
      const enlace = normalizarRedPerfil(campo, valor)
      if (valor && !enlace) {
        setRedInvalida(campo)
        ref.current?.querySelector<HTMLInputElement>(`#perfil-${campo}`)?.focus()
        return
      }
      enlaces[campo] = enlace
    }

    onGuardar({ full_name: nombre, username: username.trim(), bio: bio.trim(), redes: enlaces }, archivo)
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
            <p>Tu foto se muestra en tu perfil y junto a «Mi perfil» en la barra de navegación.</p>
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
                  Cambiar foto
                  <input
                    type="file"
                    accept={TIPOS_AVATAR.join(',')}
                    aria-describedby="perfil-foto-reglas"
                    onChange={elegirArchivo}
                    disabled={guardando}
                  />
                </label>
                <p id="perfil-foto-reglas" className="perfil-helper">
                  PNG, JPG, WebP o AVIF de hasta 5 MB. Tu foto se recorta en formato cuadrado
                  y se muestra en tu perfil público.
                </p>
                {archivo && guardando && <p className="perfil-helper" role="status">Estamos guardando tu foto…</p>}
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
              <label htmlFor="perfil-bio">Descripción</label>
              <textarea
                id="perfil-bio"
                rows={4}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Cuéntanos sobre tu equipo, tus proyectos o los componentes que te interesan."
                disabled={guardando}
              />
              <span className="helper perfil-contador">{bio.length}/280</span>
            </div>

            <fieldset className="perfil-redes-campos">
              <legend>Redes sociales</legend>
              <p className="perfil-helper" id="perfil-redes-ayuda">
                Pega el enlace a tu perfil o canal. Los enlaces son opcionales y aparecen en tu perfil público.
              </p>
              {REDES_PERFIL.map(({ campo, nombre, host, ejemplo }) => (
                <div className="field" key={campo}>
                  <label htmlFor={`perfil-${campo}`}>{nombre}</label>
                  <input
                    id={`perfil-${campo}`}
                    type="url"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={240}
                    placeholder={`https://${host}${ejemplo}`}
                    value={redes[campo]}
                    aria-invalid={redInvalida === campo}
                    aria-describedby={redInvalida === campo ? 'perfil-redes-error' : 'perfil-redes-ayuda'}
                    onChange={(e) => {
                      setRedes({ ...redes, [campo]: e.target.value })
                      if (redInvalida === campo) setRedInvalida(null)
                    }}
                    disabled={guardando}
                  />
                  {redInvalida === campo && (
                    <p className="perfil-redes-error" id="perfil-redes-error" role="alert">
                      Ingresa un enlace válido de {nombre} que empiece con https://.
                    </p>
                  )}
                </div>
              ))}
            </fieldset>

            {mensaje && (
              <Aviso tipo="error">
                {mensaje}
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
