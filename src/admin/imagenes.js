const LADO_MAXIMO = 1600
const CALIDAD = 0.82

function cargarImagen(archivo) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolver(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      rechazar(new Error(`No se pudo leer la foto "${archivo.name}".`))
    }
    img.src = url
  })
}

/** Achica la foto a 1600 px y la pasa a JPEG para que suba rápido. Devuelve base64. */
export async function prepararFoto(archivo) {
  if (!archivo.type.startsWith('image/')) {
    throw new Error(`"${archivo.name}" no es una imagen.`)
  }
  const img = await cargarImagen(archivo)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight))
  const ancho = Math.round(img.naturalWidth * escala)
  const alto = Math.round(img.naturalHeight * escala)

  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const ctx = lienzo.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, ancho, alto)
  ctx.drawImage(img, 0, 0, ancho, alto)

  const dataUrl = lienzo.toDataURL('image/jpeg', CALIDAD)
  return {
    nombre: archivo.name.replace(/\.[^.]+$/, '') + '.jpg',
    mimeType: 'image/jpeg',
    data: dataUrl.split(',')[1],
  }
}
