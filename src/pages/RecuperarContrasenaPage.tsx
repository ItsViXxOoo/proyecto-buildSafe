import { Aviso } from '../components/Aviso'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { authErrorMessage } from '../lib/authErrors'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RecuperarContrasenaPage() {
  const emailRef = useRef<HTMLInputElement>(null)
  const enviandoRef = useRef(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [correoEnviado, setCorreoEnviado] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (enviandoRef.current) return
    setError(null)

    const correo = email.trim().toLowerCase()
    if (!correo) {
      setError('Ingresa tu correo electrónico.')
      return
    }
    if (!EMAIL_RE.test(correo)) {
      setError('Ingresa un correo electrónico válido.')
      return
    }

    enviandoRef.current = true
    setLoading(true)
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(correo, {
        redirectTo: `${window.location.origin}/restablecer-contrasena`,
      })
      if (err) {
        setError(authErrorMessage(err))
        return
      }
      setCorreoEnviado(correo)
      setEnviado(true)
    } catch {
      setError('No pudimos enviar el enlace. Vuelve a intentarlo.')
    } finally {
      enviandoRef.current = false
      setLoading(false)
    }
  }

  function usarOtroCorreo() {
    setEnviado(false)
    setError(null)
    setEmail('')
    setTimeout(() => emailRef.current?.focus(), 50)
  }

  if (enviado) {
    return (
      <div className="card auth-card">
        <div className="auth-result" role="status" aria-live="polite">
          <span
            className="material-symbols-outlined auth-result-icon"
            aria-hidden="true"
          >
            mark_email_read
          </span>
          <h1>Revisa tu correo</h1>
          <p>
            Si existe una cuenta asociada a <strong>{correoEnviado}</strong>, te
            enviamos un enlace para restablecer tu contraseña. Revisa la carpeta de correo no deseado si no
            lo ves.
          </p>
          <p className="auth-result-note">
            El enlace vence y es de un solo uso.
          </p>
          <div className="auth-result-actions">
            <Link to="/login" className="btn btn-primary btn-block">
              Volver a iniciar sesión
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-block"
              onClick={usarOtroCorreo}
            >
              Usar otro correo
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card auth-card">
      <div className="auth-brand">
        <h1>Recuperar contraseña</h1>
        <p>
          Ingresa tu correo y te enviaremos un enlace para crear una nueva
          contraseña.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {error && (
          <Aviso tipo="error" titulo="No pudimos enviar el enlace">
            {error}
          </Aviso>
        )}
        <div className="field">
          <label htmlFor="email">Correo electrónico</label>
          <div className="input-wrap">
            <span
              className="material-symbols-outlined input-leading"
              aria-hidden="true"
            >
              mail
            </span>
            <input
              ref={emailRef}
              id="email"
              type="email"
              autoComplete="email"
              placeholder="ejemplo@correo.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={loading}
        >
          {loading ? 'Enviando…' : 'Enviar enlace de recuperación'}
        </button>
      </form>

      <p className="auth-footer-link">
        <Link to="/login">Volver a iniciar sesión</Link>
      </p>
    </div>
  )
}
