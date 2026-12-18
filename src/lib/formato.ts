// Formato de precios del catálogo.
//
// Los precios y los presupuestos del wizard están en USD. Se muestran con el
// prefijo explícito (`US$`) para que no se confundan con pesos chilenos, ya que
// el resto de la interfaz está en español de Chile.

export function fmtPrecio(valor: number | null | undefined): string {
  if (valor == null || Number.isNaN(valor)) return '—'
  return `US$ ${valor.toLocaleString('es-CL')}`
}
