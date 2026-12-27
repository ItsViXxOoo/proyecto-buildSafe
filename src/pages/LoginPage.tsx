import { Aviso } from '../components/Aviso'
import { AccesoGoogle } from '../components/auth/AccesoGoogle'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { authErrorMessage } from '../lib/authErrors'
import { useAuth } from '../lib/auth-context'
import { destinoLocal } from '../lib/authUrl'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { showToast } = useAuth()
  const locationState = location.state as {
    from?: string
    mensaje?: string
    tipoAviso?: 'exito' | 'advertencia'
  } | null
  const from = destinoLocal(locationState?.from)
  const emailRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [mensaje] = useState<string | null>(() => locationState?.mensaje ?? null)
  const [tipoAviso] = useState(() => locationState?.tipoAviso ?? 'exito')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // El aviso de éxito se muestra una sola vez: al recargar /login ya no queda
  // guardado en el historial. Si venía un destino, se conserva.
  useEffect(() => {
    if (!locationState?.mensaje) return
    navigate(location.pathname, {
      replace: true,
      state: from !== '/' ? { from } : null,
    })
  }, [from, location.pathname, locationState?.mensaje, navigate])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    const correo = email.trim()
    if (!correo || emailRef.current?.validity.typeMismatch) {
      setError('Ingresa un correo electrónico válido.')
      emailRef.current?.focus()
      return
    }
    if (!password) {
      setError('Ingresa tu contraseña.')
      return
    }

    setLoading(true)
    try {
      const { error: err } = await supabase.auth.signInWithPassword({
        email: correo,
        password,
      })
      if (err) {
        setError(authErrorMessage(err))
        return
      }
      showToast('Sesión iniciada correctamente')
      navigate(from, { replace: true })
    } catch {
      setError('Intenta de nuevo en unos momentos.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card auth-card">
      <div className="auth-brand">
        <h1>Iniciar sesión</h1>
        <p>Accede a tus proyectos y configuraciones guardadas.</p>
      </div>

      {mensaje && (
        <Aviso tipo={tipoAviso}>
          {mensaje}
        </Aviso>
      )}
      <form onSubmit={handleSubmit} noValidate>
        {error && (
          <Aviso tipo="error" titulo="No pudimos iniciar sesión">
            {error}
          </Aviso>
        )}
        <div className="field">
          <label htmlFor="email">Correo electrónico</label>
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

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="password">Contraseña</label>
            <Link to="/recuperar-contrasena" className="field-link">
              ¿Te olvidaste de tu contraseña?
            </Link>
          </div>
          <div className="password-wrap">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle password-toggle--texto"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Ingresando…' : 'Iniciar sesión'}
        </button>
      </form>

      <AccesoGoogle destino={from} volver="/login" disabled={loading} />

      <p className="auth-footer-link">
        ¿Todavía no tienes una cuenta?{' '}
        <Link to="/registro">Crea una cuenta</Link>
      </p>
    </div>
  )
}
