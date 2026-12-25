import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { FotoCatalogo } from './FotoCatalogo'
import { IconoInterfaz } from './IconoInterfaz'
import { normalizarBusqueda } from '../lib/catalogo'
import './selector.css'

export interface OpcionCatalogo {
  value: string
  label: string
  detalle?: string | null
  foto?: string | null
}

const MAX_RESULTADOS = 30

export function SelectorCatalogo({ id, etiqueta, value, onChange, opciones, disabled }: {
  id?: string
  etiqueta?: string
  value: string
  onChange: (value: string) => void
  opciones: readonly OpcionCatalogo[]
  disabled?: boolean
}) {
  const uid = useId()
  const input = useRef<HTMLInputElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [indice, setIndice] = useState(-1)
  const seleccion = opciones.find((opcion) => opcion.value === value)
  const resultados = useMemo(() => {
    const tokens = normalizarBusqueda(busqueda).split(/\s+/).filter(Boolean)
    return tokens.length
      ? opciones.filter((opcion) => opcion.value && tokens.every((token) =>
          normalizarBusqueda(`${opcion.label} ${opcion.detalle ?? ''}`).includes(token),
        ))
      : opciones
  }, [busqueda, opciones])
  const visibles = resultados.slice(0, MAX_RESULTADOS)
  const mostrar = abierto && !disabled

  function cerrar() {
    setAbierto(false)
    setBusqueda('')
    setIndice(-1)
  }

  function elegir(opcion: OpcionCatalogo) {
    onChange(opcion.value)
    cerrar()
  }

  function teclado(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && mostrar) {
      event.preventDefault()
      event.stopPropagation()
      cerrar()
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setAbierto(true)
      const ultimo = visibles.length - 1
      const siguiente = event.key === 'ArrowDown' ? Math.min(indice + 1, ultimo) : indice <= 0 ? ultimo : indice - 1
      setIndice(siguiente)
      requestAnimationFrame(() => lista.current?.children[siguiente]?.scrollIntoView({ block: 'nearest' }))
    }
    if (event.key === 'Enter' && mostrar) {
      event.preventDefault()
      const opcion = visibles[indice >= 0 ? indice : 0]
      if (opcion) elegir(opcion)
    }
  }

  return (
    <div className="selector-catalogo" onBlur={cerrar}>
      <div className="selector selector-catalogo-campo">
        {!mostrar && seleccion?.value && <FotoCatalogo url={seleccion.foto} />}
        <input
          ref={input}
          id={id}
          aria-label={etiqueta}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={mostrar}
          aria-controls={`${uid}-opciones`}
          aria-activedescendant={mostrar && visibles[indice] ? `${uid}-${indice}` : undefined}
          autoComplete="off"
          placeholder={disabled ? 'Sin modelos disponibles' : 'Buscar por nombre o marca'}
          value={mostrar ? busqueda : seleccion?.value ? seleccion.label : ''}
          disabled={disabled}
          onFocus={() => setAbierto(true)}
          onClick={() => setAbierto(true)}
          onChange={(event) => {
            setBusqueda(event.target.value)
            setAbierto(true)
            setIndice(-1)
          }}
          onKeyDown={teclado}
        />
        <button type="button" className="selector-catalogo-toggle" tabIndex={-1}
          aria-label={mostrar ? 'Cerrar lista' : 'Abrir lista'} disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (mostrar) cerrar()
            else {
              input.current?.focus()
              setAbierto(true)
            }
          }}>
          <IconoInterfaz nombre="expand_more" />
        </button>
      </div>
      <div className="selector-catalogo-menu" hidden={!mostrar}>
        <ul id={`${uid}-opciones`} ref={lista} role="listbox" aria-label="Modelos disponibles">
          {mostrar && visibles.map((opcion, posicion) => (
            <li key={opcion.value} id={`${uid}-${posicion}`} role="option"
              aria-selected={opcion.value === value} data-activa={posicion === indice}
              onMouseDown={(event) => event.preventDefault()} onClick={() => elegir(opcion)}>
              {opcion.value && <FotoCatalogo url={opcion.foto} />}
              <span className="selector-catalogo-texto">
                <strong>{opcion.label}</strong>
                {opcion.detalle && <small>{opcion.detalle}</small>}
              </span>
              {opcion.value === value && <IconoInterfaz nombre="check" />}
            </li>
          ))}
        </ul>
        {mostrar && resultados.length === 0 && <p role="status">No encontramos modelos con ese nombre.</p>}
        {mostrar && resultados.length > MAX_RESULTADOS && <p role="status">Escribí un nombre para acotar los resultados.</p>}
      </div>
    </div>
  )
}
