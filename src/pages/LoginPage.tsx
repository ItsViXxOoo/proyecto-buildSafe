import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/auth/AuthShell'
import { supabase } from '../lib/supabase'
import { authErrorMessage } from '../lib/authErrors'
import { useAuth } from '../lib/auth-context'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { showToast } = useAuth()
  const errorRef = useRef<HTMLDivElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const from = (location.state as { from?: string })?.from ?? '/'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)
    if (err) {
      setError(authErrorMessage(err))
      setTimeout(() => {
        errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
      return
    }
    showToast('Sesión iniciada correctamente')
    navigate(from, { replace: true })
  }

  return (
    <AuthShell
      title="Iniciá sesión"
      subtitle="Accedé a tus proyectos y configuraciones guardadas."
    >
      {error && (
        <div ref={errorRef} className="auth-alert auth-alert--error" role="alert">
          {error}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="email">Correo electrónico</label>
          <div className="auth-input-wrap">
            <Mail aria-hidden="true" />
            <input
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

        <div className="auth-field">
          <label htmlFor="password">Contraseña</label>
          <div className="auth-input-wrap auth-input-wrap--password">
            <Lock aria-hidden="true" />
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
              className="auth-password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={
                showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="auth-submit"
          disabled={loading}
        >
          {loading ? 'Ingresando…' : 'Iniciá sesión'}
        </button>
      </form>

      <div className="auth-divider">O continuá con</div>
      <div className="auth-oauth">
        <button
          type="button"
          className="auth-oauth-btn"
          disabled
          title="Disponible próximamente"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.18v2.98h5.28c-.23 1.5-1.7 4.4-5.28 4.4-3.18 0-5.77-2.63-5.77-5.88s2.59-5.88 5.77-5.88c1.81 0 3.02.77 3.71 1.44l2.53-2.44C16.85 4.28 14.72 3.3 12.17 3.3 7.13 3.3 3.05 7.38 3.05 12.4s4.08 9.1 9.12 9.1c5.26 0 8.75-3.7 8.75-8.9 0-.6-.06-1.06-.15-1.5Z"
            />
          </svg>
          Google
        </button>
        <button
          type="button"
          className="auth-oauth-btn"
          disabled
          title="Disponible próximamente"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M16.37 12.72c-.02-2.2 1.8-3.26 1.88-3.31-1.02-1.5-2.62-1.7-3.18-1.72-1.35-.14-2.64.8-3.33.8-.69 0-1.75-.78-2.87-.76-1.48.02-2.84.86-3.6 2.18-1.53 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.25 2.74 2.2 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.7.71 2.87.69 1.18-.02 1.94-1.08 2.67-2.14.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.34-3.51ZM14.16 6.42c.6-.73 1.01-1.74.9-2.75-.87.04-1.92.58-2.54 1.3-.56.65-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22Z"
            />
          </svg>
          Apple
        </button>
      </div>

      <p className="auth-footer">
        ¿No tenés una cuenta? <Link to="/registro">Creá una</Link>
      </p>
    </AuthShell>
  )
}
