import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Aviso } from '../components/Aviso'
import { completarGoogle } from '../lib/authGoogle'
import { useAuth } from '../lib/auth-context'

export function GoogleCallbackPage() {
  const navigate = useNavigate()
  const { showToast } = useAuth()
  const operacion = useRef<ReturnType<typeof completarGoogle> | null>(null)
  const [fallo, setFallo] = useState<Awaited<ReturnType<typeof completarGoogle>> | null>(null)

  useEffect(() => {
    let activo = true
    operacion.current ??= completarGoogle()
    void operacion.current.then((resultado) => {
      if (!activo) return
      if (resultado.correcto) {
        showToast('Sesión iniciada correctamente')
        navigate(resultado.destino, { replace: true })
      } else {
        setFallo(resultado)
      }
    })
    return () => { activo = false }
  }, [navigate, showToast])

  return (
    <div className="card auth-card">
      <div className="auth-brand">
        <h1>{fallo ? 'No pudimos iniciar sesión con Google' : 'Conectando con Google'}</h1>
      </div>
      {fallo ? (
        <>
          <Aviso tipo="error">Vuelve al formulario para intentar de nuevo.</Aviso>
          <Link className="btn btn-primary btn-block auth-footer-link" to={fallo.volver}
            state={{ from: fallo.destino }} replace>Volver al formulario</Link>
        </>
      ) : <p role="status">Estamos verificando tu cuenta de Google…</p>}
    </div>
  )
}
