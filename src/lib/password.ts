export const MIN_PASSWORD_LENGTH = 8

export function passwordScore(password: string): number {
  if (!password) return 0
  let score = 0
  if (password.length >= MIN_PASSWORD_LENGTH) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return Math.min(score, 4)
}

export const SCORE_LABELS = ['', 'Débil', 'Regular', 'Buena', 'Fuerte']

export function validarContrasena(password: string): string | null {
  if (!password) return 'Ingresá una contraseña.'
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`
  }
  return null
}
