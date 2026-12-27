import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { explicarTermino } from '../lib/glosario'
import { IconoInterfaz } from './IconoInterfaz'
import './termino-tecnico.css'

export function TerminoTecnico({ termino, definicion = explicarTermino(termino), soloIcono = false, enTexto = false }: {
  termino: string
  definicion?: string
  soloIcono?: boolean
  enTexto?: boolean
}) {
  const titulo = useId()
  const boton = useRef<HTMLButtonElement>(null)
  const dialogo = useRef<HTMLDialogElement>(null)
  const [abierto, setAbierto] = useState(false)

  if (!definicion) return <>{termino}</>

  return (
    <>
      <button
        ref={boton}
        className={'termino-tecnico' + (soloIcono ? ' termino-tecnico--icono' : enTexto ? ' termino-tecnico--texto' : '')}
        type="button"
        aria-label={`Qué significa ${termino}`}
        aria-haspopup="dialog"
        onClick={() => setAbierto(true)}
      >
        {!soloIcono && <span>{termino}</span>}
        {!enTexto && <IconoInterfaz nombre="help" />}
      </button>
      {abierto && createPortal(
        <dialog
          ref={(el) => {
            dialogo.current = el
            if (el && !el.open) el.showModal()
          }}
          className="termino-dialogo"
          aria-labelledby={titulo}
          onKeyDown={(e) => e.stopPropagation()}
          onClose={() => {
            setAbierto(false)
            boton.current?.focus({ preventScroll: true })
          }}
        >
          <div className="termino-dialogo-cab">
            <h2 id={titulo}>{termino}</h2>
            <button type="button" className="btn btn-ghost" aria-label="Cerrar explicación"
              onClick={() => dialogo.current?.close()}>
              <IconoInterfaz nombre="close" />
            </button>
          </div>
          <p>{definicion}</p>
          <Link to="/ayuda" onClick={() => dialogo.current?.close()}>Ver glosario de BuildSafe</Link>
        </dialog>,
        document.body,
      )}
    </>
  )
}
