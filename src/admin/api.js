import { API_URL } from '../lib/catalogo'

const CLAVE_SESION = 'gordito:admin'

export const apiConfigurada = Boolean(API_URL)

export function leerClave() {
  try {
    return sessionStorage.getItem(CLAVE_SESION) || ''
  } catch {
    return ''
  }
}

export function guardarClave(clave) {
  try {
    if (clave) sessionStorage.setItem(CLAVE_SESION, clave)
    else sessionStorage.removeItem(CLAVE_SESION)
  } catch {
    /* sin sessionStorage: habrá que volver a ingresar la clave */
  }
}

/**
 * Llama a la aplicación web de Apps Script.
 * Se manda como text/plain para evitar el preflight CORS que Apps Script no soporta.
 */
export async function llamar(action, datos = {}, clave = leerClave()) {
  if (!API_URL) throw new Error('Falta configurar VITE_API_URL.')

  let respuesta
  try {
    respuesta = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({ action, password: clave, ...datos }),
    })
  } catch (fallo) {
    throw new Error('No hay conexión con la planilla. Revisá internet y probá de nuevo.', {
      cause: fallo,
    })
  }

  let json
  try {
    json = await respuesta.json()
  } catch (fallo) {
    throw new Error('La planilla devolvió una respuesta inesperada.', { cause: fallo })
  }
  if (!json?.ok) {
    const error = new Error(json?.error || 'Ocurrió un error.')
    error.esClave = /contraseña|intentos/i.test(error.message)
    throw error
  }
  return json
}
