/** Correo que ya pertenece a una cuenta. */
export const EMAIL_YA_REGISTRADO = 'Ese correo ya tiene una cuenta.'

const RATE_LIMIT =
  'Hiciste demasiadas solicitudes. Espera unos minutos antes de volver a intentarlo.'
const NUEVA_DISTINTA =
  'La nueva contraseña debe ser distinta de la anterior.'
const ENLACE_INVALIDO =
  'El enlace de recuperación venció o no es válido. Solicita uno nuevo.'

const CODES: Record<string, string> = {
  over_email_send_rate_limit: RATE_LIMIT,
  over_request_rate_limit: RATE_LIMIT,
  same_password: NUEVA_DISTINTA,
  weak_password: 'La contraseña es demasiado débil. Prueba con una más segura.',
  otp_expired: ENLACE_INVALIDO,
}

const MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'user already registered': EMAIL_YA_REGISTRADO,
  'User already registered': EMAIL_YA_REGISTRADO,
  'Password should be at least 6 characters.':
    'La contraseña debe tener al menos 8 caracteres.',
  'Email not confirmed': 'Todavía falta confirmar tu correo electrónico. Revisa tu bandeja de entrada.',
  'Signup requires a valid password': 'Ingresa una contraseña válida.',
  'Unable to validate email address: invalid format':
    'Ingresa un correo electrónico válido.',
  'Anonymous sign-ins are disabled': 'El registro está temporalmente deshabilitado.',
  'Email rate limit exceeded': RATE_LIMIT,
  'Too many requests': RATE_LIMIT,
  'New password should be different from the old password.': NUEVA_DISTINTA,
  'Auth session missing!': ENLACE_INVALIDO,
  'Email link is invalid or has expired': ENLACE_INVALIDO,
}

export function authErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const code =
      'code' in error ? String((error as { code: unknown }).code ?? '') : ''
    if (code && CODES[code]) return CODES[code]

    const status =
      'status' in error ? (error as { status: unknown }).status : undefined
    if (status === 429) return RATE_LIMIT

    if ('message' in error) {
      const message = String((error as { message: unknown }).message)
      if (MESSAGES[message]) return MESSAGES[message]
      if (/already registered/i.test(message)) return EMAIL_YA_REGISTRADO
      if (/rate limit/i.test(message)) return RATE_LIMIT
      if (/different from the old password/i.test(message)) return NUEVA_DISTINTA
      if (/link is invalid or has expired|session missing/i.test(message)) {
        return ENLACE_INVALIDO
      }
      // Los detalles técnicos del proveedor no se muestran en el formulario.
    }
  }
  return 'Ocurrió un error. Intenta de nuevo.'
}
