import {
  AtSign,
  CalendarDays,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User,
  UserRound,
} from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/auth/AuthShell'
import { supabase } from '../lib/supabase'
import { authErrorMessage, EMAIL_YA_REGISTRADO } from '../lib/authErrors'

function passwordScore(password: string): number {
  if (!password) return 0
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return Math.min(score, 4)
}

const SCORE_LABELS = ['', 'Débil', 'Regular', 'Buena', 'Fuerte']

/** Fecha de hoy en horario local, en formato YYYY-MM-DD (sin UTC). */
function fechaHoyISO(): string {
  const hoy = new Date()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return `${hoy.getFullYear()}-${mes}-${dia}`
}

export function RegisterPage() {
  const navigate = useNavigate()
  const errorRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLDivElement>(null)
  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailDuplicado, setEmailDuplicado] = useState(false)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const score = useMemo(() => passwordScore(password), [password])

  function validate(): string | null {
    const u = username.trim()
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(u)) {
      return 'El username debe tener entre 3 y 30 caracteres (letras, números o guiones bajos).'
    }
    if (!firstName.trim() || !lastName.trim()) {
      return 'Completá tu nombre y apellido.'
    }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/.test(firstName.trim())) {
      return 'El nombre solo puede contener letras.'
    }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/.test(lastName.trim())) {
      return 'El apellido solo puede contener letras.'
    }
    if (!birthDate) {
      return 'Ingresá tu fecha de nacimiento.'
    }
    // Comparación de strings ISO locales: evita que la zona horaria deje pasar
    // el día de hoy o una fecha futura.
    if (birthDate >= fechaHoyISO()) {
      return 'La fecha de nacimiento debe ser anterior a hoy.'
    }
    if (!password) {
      return 'Ingresá una contraseña.'
    }
    if (!email.trim()) {
      return 'Ingresá tu email.'
    }
    return null
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setEmailDuplicado(false)
    setSuccess(null)

    function scrollAlMensaje(ref: { current: HTMLDivElement | null }) {
      setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 120)
    }

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      scrollAlMensaje(errorRef)
      return
    }

    setLoading(true)
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim()
    const emailNormalizado = email.trim().toLowerCase()

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: emailNormalizado,
      password,
      options: {
        data: {
          username: username.trim(),
          full_name: fullName,
          birth_date: birthDate,
        },
      },
    })

    if (signUpError) {
      setLoading(false)
      const duplicado = /already registered/i.test(signUpError.message)
      setEmailDuplicado(duplicado)
      setError(authErrorMessage(signUpError))
      scrollAlMensaje(errorRef)
      return
    }

    setLoading(false)

    // Con la confirmación por email activa, Supabase no devuelve error cuando
    // el correo ya existe: devuelve un usuario sin identidades para no revelar
    // qué correos están registrados. Lo interpretamos como correo ocupado.
    if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
      setEmailDuplicado(true)
      setError(EMAIL_YA_REGISTRADO)
      scrollAlMensaje(errorRef)
      return
    }

    if (data.session) {
      navigate('/')
      return
    }

    setSuccess('Revisá tu email para confirmar tu cuenta y luego iniciá sesión.')
    scrollAlMensaje(successRef)
  }

  return (
    <AuthShell
      title="Creá tu cuenta"
      subtitle="Unite a BuildSafe para planificar tu próxima PC."
    >
      {error && (
        <div ref={errorRef} className="auth-alert auth-alert--error" role="alert">
          <span>{error}</span>{' '}
          {emailDuplicado && (
            <Link to="/login" className="auth-alert-link">
              Iniciá sesión con ese correo
            </Link>
          )}
        </div>
      )}
      {success && (
        <div
          ref={successRef}
          className="auth-alert auth-alert--success"
          role="status"
        >
          {success}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="username">Nombre de usuario</label>
          <div className="auth-input-wrap">
            <UserRound aria-hidden="true" />
            <input
              id="username"
              type="text"
              autoComplete="username"
              placeholder="gamer_pro_99"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <p className="auth-helper">
            Entre 3 y 30 caracteres. Letras, números y guiones bajos.
          </p>
        </div>

        <div className="auth-field-row">
          <div className="auth-field">
            <label htmlFor="first-name">Nombre</label>
            <div className="auth-input-wrap">
              <User aria-hidden="true" />
              <input
                id="first-name"
                type="text"
                autoComplete="given-name"
                placeholder="Juan"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
          </div>
          <div className="auth-field">
            <label htmlFor="last-name">Apellido</label>
            <div className="auth-input-wrap">
              <User aria-hidden="true" />
              <input
                id="last-name"
                type="text"
                autoComplete="family-name"
                placeholder="Pérez"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="birth-date">Fecha de nacimiento</label>
          <div className="auth-input-wrap">
            <CalendarDays aria-hidden="true" />
            <input
              id="birth-date"
              type="date"
              required
              max={fechaHoyISO()}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>
          <p className="auth-helper">Debe ser una fecha anterior a hoy.</p>
        </div>

        <div className="auth-field">
          <label htmlFor="email">Email</label>
          <div className="auth-input-wrap">
            <AtSign aria-hidden="true" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="tu@email.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <p className="auth-helper">Te enviaremos un email de confirmación.</p>
        </div>

        <div className="auth-field">
          <label htmlFor="password">Contraseña</label>
          <div className="auth-input-wrap auth-input-wrap--password">
            <Lock aria-hidden="true" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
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
          <div className="auth-strength" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={score >= n ? `on-${score}` : undefined} />
            ))}
          </div>
          <div className="auth-strength-meta">
            <p className="auth-helper">Mínimo 8 caracteres.</p>
            <span className="auth-strength-label">
              {password ? SCORE_LABELS[score] : ''}
            </span>
          </div>
        </div>

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
        <p className="auth-secure">
          <ShieldCheck aria-hidden="true" />
          Tus credenciales se guardan de forma segura.
        </p>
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
        ¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link>
      </p>
    </AuthShell>
  )
}
