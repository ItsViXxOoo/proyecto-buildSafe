import { Aviso } from '../components/Aviso'
import { AccesoGoogle } from '../components/auth/AccesoGoogle'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { authErrorMessage, EMAIL_YA_REGISTRADO } from '../lib/authErrors'
import { useAuth } from '../lib/auth-context'
import { destinoLocal } from '../lib/authUrl'
import {
  SCORE_LABELS,
  passwordScore,
  validarContrasena,
} from '../lib/password'

/** Fecha de hoy en horario local, en formato YYYY-MM-DD (sin UTC). */
function fechaHoyISO(): string {
  const hoy = new Date()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return `${hoy.getFullYear()}-${mes}-${dia}`
}

export function RegisterPage() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { showToast } = useAuth()
  const confirmacionRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const [username, setUsername] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailDuplicado, setEmailDuplicado] = useState(false)
  const [correoRegistrado, setCorreoRegistrado] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const score = useMemo(() => passwordScore(password), [password])

  function validate(): string | null {
    const u = username.trim()
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(u)) {
      return 'El nombre de usuario debe tener entre 3 y 30 caracteres y solo puede incluir letras, números y guiones bajos.'
    }
    if (!firstName.trim() || !lastName.trim()) {
      return 'Completa tu nombre y apellido.'
    }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/.test(firstName.trim())) {
      return 'El nombre solo puede contener letras.'
    }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/.test(lastName.trim())) {
      return 'El apellido solo puede contener letras.'
    }
    if (!birthDate) {
      return 'Ingresa tu fecha de nacimiento.'
    }
    // Comparación de strings ISO locales: evita que la zona horaria deje pasar
    // el día de hoy o una fecha futura.
    if (birthDate >= fechaHoyISO()) {
      return 'La fecha de nacimiento debe ser anterior a hoy.'
    }
    const passwordError = validarContrasena(password)
    if (passwordError) {
      return passwordError
    }
    if (!email.trim() || emailRef.current?.validity.typeMismatch) {
      return 'Ingresa un correo electrónico válido.'
    }
    return null
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    setEmailDuplicado(false)

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim()
    const emailNormalizado = email.trim().toLowerCase()

    try {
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
        setEmailDuplicado(/already registered/i.test(signUpError.message))
        setError(authErrorMessage(signUpError))
        return
      }

      if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
        setEmailDuplicado(true)
        setError(EMAIL_YA_REGISTRADO)
        return
      }

      if (data.session) {
        showToast('Tu cuenta de BuildSafe está lista')
        navigate('/')
        return
      }

      setPassword('')
      setCorreoRegistrado(emailNormalizado)
    } catch {
      setError('No se pudo completar el registro. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (correoRegistrado) confirmacionRef.current?.focus()
  }, [correoRegistrado])

  if (correoRegistrado) {
    return (
      <div className="card auth-card">
        <div className="auth-result">
          <span className="material-symbols-outlined auth-result-icon" aria-hidden="true">
            mark_email_read
          </span>
          <h1 ref={confirmacionRef} tabIndex={-1}>Confirma tu correo</h1>
          <p>
            Te enviamos un enlace a <strong>{correoRegistrado}</strong>. Abrilo
            para confirmar tu cuenta. Si no lo ves, revisa la carpeta de correo no deseado.
          </p>
          <div className="auth-result-actions">
            <Link to="/login" className="btn btn-primary btn-block">
              Volver al inicio de sesión
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card auth-card">
      <div className="auth-brand">
        <h1>Crear una cuenta</h1>
        <p>Únete a BuildSafe para planificar tu próxima PC.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {error && (
          <Aviso tipo="error" titulo="No pudimos crear tu cuenta">
            {error}
            {emailDuplicado && (
              <Link to="/login" className="aviso-enlace">
                Inicia sesión con ese correo
              </Link>
            )}
          </Aviso>
        )}
        <div className="field">
          <label htmlFor="username">Nombre de usuario</label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="gamer_pro_99"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <p className="helper">
            Entre 3 y 30 caracteres. Letras, números y guiones bajos.
          </p>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="first-name">Nombre</label>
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
          <div className="field">
            <label htmlFor="last-name">Apellido</label>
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

        <div className="field">
          <label htmlFor="birth-date">Fecha de nacimiento</label>
          <input
            id="birth-date"
            type="date"
            required
            max={fechaHoyISO()}
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
          <p className="helper">Debe ser una fecha anterior a hoy.</p>
        </div>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            ref={emailRef}
            id="email"
            type="email"
            autoComplete="email"
            placeholder="tu@email.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <p className="helper">Te enviaremos un email de confirmación.</p>
        </div>

        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <div className="password-wrap">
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
              className="password-toggle password-toggle--texto"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={showPassword}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          <div className="strength" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={score >= n ? `on-${score}` : undefined} />
            ))}
          </div>
          <p className="strength-label">{password ? SCORE_LABELS[score] : ''}</p>
          <p className="helper">Mínimo 8 caracteres.</p>
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Creando cuenta…' : 'Registrarse'}
        </button>
        <p className="helper" style={{ textAlign: 'center', marginTop: 8 }}>
          Tus credenciales se guardan de forma segura.
        </p>
      </form>

      <AccesoGoogle destino={destinoLocal(state?.from)} volver="/registro" disabled={loading} />

      <p className="auth-footer-link">
        ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
      </p>
    </div>
  )
}
