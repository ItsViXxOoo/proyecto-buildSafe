import { useState } from 'react'
import { Aviso } from '../Aviso'
import { iniciarConGoogle } from '../../lib/authGoogle'

export function AccesoGoogle({ destino = '/', volver, disabled }: {
  destino?: string
  volver: '/login' | '/registro'
  disabled?: boolean
}) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function continuar() {
    if (ocupado) return
    setOcupado(true)
    setError(null)
    try {
      if (!await iniciarConGoogle(destino, volver)) {
        setError('El acceso con Google todavía no está habilitado.')
        setOcupado(false)
      }
    } catch {
      setError('No pudimos abrir Google. Vuelve a intentarlo.')
      setOcupado(false)
    }
  }

  return (
    <div className="auth-google">
      {error && <Aviso tipo="error">{error}</Aviso>}
      <button type="button" className="btn btn-ghost btn-block" disabled={disabled || ocupado} onClick={() => void continuar()}>
        {ocupado ? 'Abriendo Google…' : 'Continuar con Google'}
      </button>
    </div>
  )
}
