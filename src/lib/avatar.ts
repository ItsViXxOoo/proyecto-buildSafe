export const TIPOS_AVATAR = ['image/png', 'image/jpeg', 'image/webp', 'image/avif']
const MAX_AVATAR = 5 * 1024 * 1024
const LADO_AVATAR = 512

export function validarArchivoAvatar(archivo: File) {
  if (!TIPOS_AVATAR.includes(archivo.type)) return 'Formato no permitido. Usa PNG, JPG, WebP o AVIF.'
  if (archivo.size > MAX_AVATAR) return 'La imagen supera los 5 MB.'
  if (!archivo.size) return 'La imagen está vacía.'
  return null
}

export async function prepararAvatar(archivo: File): Promise<Blob> {
  const problema = validarArchivoAvatar(archivo)
  if (problema) throw new Error(problema)
  let imagen: ImageBitmap
  try {
    imagen = await createImageBitmap(archivo)
  } catch {
    throw new Error('No pudimos abrir esa imagen. Prueba con otro archivo.')
  }

  try {
    // El mismo recorte cuadrado se revisa y se muestra en todos los avatares.
    const lado = Math.min(imagen.width, imagen.height)
    const canvas = document.createElement('canvas')
    canvas.width = LADO_AVATAR
    canvas.height = LADO_AVATAR
    const contexto = canvas.getContext('2d', { alpha: false })
    if (!contexto) throw new Error('No pudimos preparar la imagen.')
    contexto.fillStyle = '#fff'
    contexto.fillRect(0, 0, LADO_AVATAR, LADO_AVATAR)
    contexto.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado,
      0, 0, LADO_AVATAR, LADO_AVATAR)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No pudimos preparar la imagen.')), 'image/jpeg', 0.88)
    })
  } finally {
    imagen.close()
  }
}
