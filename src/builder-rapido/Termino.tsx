/**
 * Palabra técnica con definición simple.
 * En escritorio se ve al pasar el mouse o al enfocar con teclado; en móvil,
 * el botón "Glosario" del wizard cubre la misma necesidad.
 */
export function Termino({
  children,
  definicion,
}: {
  children: string
  definicion: string
}) {
  return (
    <span className="termino" tabIndex={0} title={definicion}>
      {children}
      <span className="termino-definicion" role="tooltip">
        {definicion}
      </span>
    </span>
  )
}
