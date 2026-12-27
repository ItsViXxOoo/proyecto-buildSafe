import { Aviso } from '../components/Aviso'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  cancelarRecuperacion,
  guardarNuevaContrasena,
  iniciarRecuperacion,
} from '../lib/recuperacion'
import { authErrorMessage } from '../lib/authErrors'
import {
  MIN_PASSWORD_LENGTH,
  SCORE_LABELS,
  passwordScore,
  validarContrasena,
} from '../lib/password'

const AVISO_TIEMPO_URGENTE_MS = 60 * 1000

type Estado = 'validando' | 'listo' | 'invalido' | 'expirado'

function esSesionVencida(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code =
    'code' in error ? String((error as { code: unknown }).code ?? '') : ''
  const message =
    'message' in error
      ? String((error as { message: unknown }).message)
      : ''

  if (
    [
      'session_not_found',
      'refresh_token_not_found',
      'bad_jwt',
      'otp_expired',
    ].includes(code)
  ) {
    return true
  }

  return /session missing|invalid jwt|jwt expired|refresh token.*not found|user.*not found/i.test(
    message,
  )
}

function formatearTiempoRestante(ms: number): string {
  const totalSegundos = Math.max(0, Math.ceil(ms / 1000))
  const minutos = Math.floor(totalSegundos / 60)
  const segundos = totalSegundos % 60
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`
}

export function RestablecerContrasenaPage() {
  const navigate = useNavigate()
  const expiraEnRef = useRef<number | null>(null)
  const loadingRef = useRef(false)
  const [estado, setEstado] = useState<Estado>('validando')
  const [emailCuenta, setEmailCuenta] = useState<string | null>(null)
  const [expiraEn, setExpiraEn] = useState<number | null>(null)
  const [restanteMs, setRestanteMs] = useState(0)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const score = useMemo(() => passwordScore(password), [password])

  const cerrarRecuperacion = useCallback(
    (motivo: 'invalido' | 'expirado') => {
      expiraEnRef.current = null
      setExpiraEn(null)
      setRestanteMs(0)
      setPassword('')
      setConfirmPassword('')
      setShowPassword(false)
      setShowConfirm(false)
      setError(null)
      setEstado(motivo)
      cancelarRecuperacion()
    },
    [],
  )

  // La verificación vive en el módulo para no consumir el enlace dos veces
  // durante StrictMode. Abandonar la página invalida la sesión efímera.
  const limpiezaRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    let activo = true
    if (limpiezaRef.current !== null) clearTimeout(limpiezaRef.current)
    void iniciarRecuperacion().then((resultado) => {
      if (!activo) return
      if (resultado.estado !== 'listo') {
        cerrarRecuperacion(resultado.estado)
        return
      }
      const { expiraEn: vencimiento, email } = resultado.recuperacion
      expiraEnRef.current = vencimiento
      setExpiraEn(vencimiento)
      setRestanteMs(Math.max(0, vencimiento - Date.now()))
      setEmailCuenta(email)
      setEstado('listo')
    })
    return () => {
      activo = false
      limpiezaRef.current = setTimeout(cancelarRecuperacion, 0)
    }
  }, [cerrarRecuperacion])

  useEffect(() => {
    if (estado !== 'listo' || expiraEn === null) return
    let cancelado = false

    const actualizar = () => {
      if (cancelado) return
      const restante = Math.max(0, expiraEn - Date.now())
      setRestanteMs(restante)

      if (restante <= 0) {
        if (loadingRef.current) return
        cancelado = true
        cerrarRecuperacion('expirado')
      }
    }

    actualizar()
    const id = window.setInterval(actualizar, 500)
    return () => {
      cancelado = true
      window.clearInterval(id)
    }
  }, [cerrarRecuperacion, estado, expiraEn])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (loadingRef.current || estado !== 'listo') return
    if (expiraEnRef.current === null || Date.now() >= expiraEnRef.current) {
      cerrarRecuperacion('expirado')
      return
    }

    const passwordError = validarContrasena(password)
    if (passwordError) {
      setError(passwordError)
      return
    }
    if (!confirmPassword) {
      setError('Confirma tu contraseña.')
      return
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    loadingRef.current = true
    setLoading(true)
    try {
      const resultado = await guardarNuevaContrasena(password)
      if (resultado.estado === 'expirado' || resultado.estado === 'invalido') {
        cerrarRecuperacion(resultado.estado)
        return
      }
      if (resultado.estado === 'error') {
        if (expiraEnRef.current === null || Date.now() >= expiraEnRef.current) {
          cerrarRecuperacion('expirado')
        } else if (esSesionVencida(resultado.error)) {
          cerrarRecuperacion('invalido')
        } else {
          setError(authErrorMessage(resultado.error))
        }
        return
      }

      expiraEnRef.current = null
      setPassword('')
      setConfirmPassword('')
      navigate('/login', {
        replace: true,
        state: {
          tipoAviso: resultado.revocacionCompleta ? 'exito' : 'advertencia',
          mensaje: resultado.revocacionCompleta
            ? 'Tu contraseña se actualizó. Inicia sesión con la nueva.'
            : 'Tu contraseña se actualizó. Inicia sesión de nuevo. No fue posible confirmar el cierre de todas las sesiones anteriores.',
        },
      })
    } catch {
      setError('No pudimos cambiar tu contraseña. Vuelve a intentarlo.')
    } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }

  if (estado === 'validando') {
    return (
      <div className="card auth-card">
        <div className="auth-result" role="status" aria-live="polite">
          <span className="auth-spinner" aria-hidden="true" />
          <h1>Validando enlace…</h1>
          <p>Estamos verificando tu enlace de recuperación.</p>
        </div>
      </div>
    )
  }

  if (estado === 'expirado') {
    return (
      <div className="card auth-card">
        <div className="auth-result" role="alert">
          <span
            className="material-symbols-outlined auth-result-icon error"
            aria-hidden="true"
          >
            timer_off
          </span>
          <h1>El tiempo para restablecer tu contraseña venció</h1>
          <p>
            Por seguridad, el formulario solo está disponible durante 10
            minutos después de abrir el enlace. Solicita uno nuevo para crear tu
            contraseña.
          </p>
          <div className="auth-result-actions">
            <Link
              to="/recuperar-contrasena"
              className="btn btn-primary btn-block"
            >
              Pedir un nuevo enlace
            </Link>
          </div>
          <p className="auth-footer-link">
            <Link to="/login">Volver a iniciar sesión</Link>
          </p>
        </div>
      </div>
    )
  }

  if (estado === 'invalido') {
    return (
      <div className="card auth-card">
        <div className="auth-result" role="alert">
          <span
            className="material-symbols-outlined auth-result-icon error"
            aria-hidden="true"
          >
            link_off
          </span>
          <h1>El enlace venció o ya fue usado</h1>
          <p>
            Los enlaces de recuperación son de un solo uso y tienen fecha de
            vencimiento. Si recargaste o saliste del formulario, solicita un nuevo enlace.
          </p>
          <div className="auth-result-actions">
            <Link
              to="/recuperar-contrasena"
              className="btn btn-primary btn-block"
            >
              Pedir un nuevo enlace
            </Link>
          </div>
          <p className="auth-footer-link">
            <Link to="/login">Volver a iniciar sesión</Link>
          </p>
        </div>
      </div>
    )
  }

  const tiempoUrgente =
    restanteMs > 0 && restanteMs <= AVISO_TIEMPO_URGENTE_MS

  return (
    <div className="card auth-card">
      <div className="auth-brand">
        <h1>Crear nueva contraseña</h1>
        <p>Ingresa una contraseña nueva para tu cuenta.</p>
      </div>

      {emailCuenta && (
        <p className="auth-account">
          Cuenta: <strong>{emailCuenta}</strong>
        </p>
      )}

      <div
        className={`auth-timer${tiempoUrgente ? ' urgente' : ''}`}
        role="timer"
        aria-live="off"
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          schedule
        </span>
        <span>
          Tiempo restante para crear tu contraseña:{' '}
          <strong>{formatearTiempoRestante(restanteMs)}</strong>
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {error && (
          <Aviso tipo="error" titulo="No pudimos actualizar tu contraseña">
            {error}
          </Aviso>
        )}
        <div className="field">
          <label htmlFor="new-password">Nueva contraseña</label>
          <div className="password-wrap">
            <span
              className="material-symbols-outlined input-leading"
              aria-hidden="true"
            >
              lock
            </span>
            <input
              id="new-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={
                showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
              aria-pressed={showPassword}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
          <div className="strength" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={score >= n ? `on-${score}` : undefined}
              />
            ))}
          </div>
          <p className="strength-label">{password ? SCORE_LABELS[score] : ''}</p>
          <p className="helper">Mínimo {MIN_PASSWORD_LENGTH} caracteres.</p>
        </div>

        <div className="field">
          <label htmlFor="confirm-password">Confirma la contraseña</label>
          <div className="password-wrap">
            <span
              className="material-symbols-outlined input-leading"
              aria-hidden="true"
            >
              lock
            </span>
            <input
              id="confirm-password"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={
                showConfirm
                  ? 'Ocultar confirmación de contraseña'
                  : 'Mostrar confirmación de contraseña'
              }
              aria-pressed={showConfirm}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {showConfirm ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={loading || restanteMs <= 0}
        >
          {loading ? 'Guardando…' : 'Guardar nueva contraseña'}
        </button>
      </form>

      <p className="auth-footer-link">
        <Link to="/login">Volver a iniciar sesión</Link>
      </p>
    </div>
  )
}
