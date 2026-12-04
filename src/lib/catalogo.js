import Papa from 'papaparse'
import { columnaDe } from './columnas'

const CLAVE_CACHE = 'gordito:catalogo:v2'
const ESPERA_MAXIMA = 12000

export const WHATSAPP =
  String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '') || '5493513187785'

/** URL de la aplicación web de Google Apps Script (panel de admin y lectura al instante). */
export const API_URL = String(import.meta.env.VITE_API_URL || '').trim()

export const INSTAGRAM =
  import.meta.env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/gorditoautomotores/'

const limpiar = (valor) =>
  String(valor ?? '')
    .replace(/\uFEFF/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Convierte cualquier link de Google Sheets al CSV que consume la app. */
export function urlCsv(valor) {
  const raw = limpiar(valor)
  if (!raw) return ''
  if (/[?&](output=csv|format=csv)/i.test(raw)) return raw

  const gid = (raw.match(/[#&?]gid=(\d+)/) || [])[1] || '0'

  // URL de publicación tipo /pubhtml (ej: .../spreadsheets/d/e/ID/pubhtml)
  const coincidenciaPub = raw.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)/)
  if (coincidenciaPub) {
    return `https://docs.google.com/spreadsheets/d/e/${coincidenciaPub[1]}/pub?output=csv&gid=${gid}`
  }

  // URL normal de Google Sheets (ej: .../spreadsheets/d/ID/edit?gid=0)
  const coincidencia = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/)
  if (!coincidencia) return raw
  return `https://docs.google.com/spreadsheets/d/${coincidencia[1]}/export?format=csv&gid=${gid}`
}

const numero = (valor) => {
  const digitos = String(valor ?? '').replace(/[^\d]/g, '')
  return digitos ? Number(digitos) : 0
}

/** Las fotos van separadas por "|" (o saltos de línea) en una sola celda. */
export function separarFotos(valor) {
  return String(valor ?? '')
    .split(/[|\n]+/)
    .map((url) => url.trim())
    .map((url) => (url.startsWith('//') ? `https:${url}` : url))
    .filter((url) => /^https?:\/\//i.test(url))
}

/** Las características van separadas por ";" (o saltos de línea). */
export function separarCaracteristicas(valor) {
  const lista = Array.isArray(valor) ? valor : String(valor ?? '').split(/[;\n]+/)
  return lista.map(limpiar).filter(Boolean)
}

function normalizar(fila) {
  const visible = limpiar(fila.visible).toUpperCase()
  if (visible === 'NO' || visible === 'N' || visible === '0') return null

  const marca = limpiar(fila.marca)
  const modelo = limpiar(fila.modelo)
  if (!marca && !modelo) return null

  const tipoTexto = limpiar(fila.tipo).toLowerCase()
  const km = numero(fila.km)
  const fotos = separarFotos(fila.foto_url || fila.foto)

  return {
    id: limpiar(fila.id),
    tipo: tipoTexto.includes('moto') ? 'moto' : 'auto',
    marca,
    modelo: modelo || 'Sin modelo',
    anio: numero(fila.anio),
    km,
    color: limpiar(fila.color) || 'Sin especificar',
    precio: numero(fila.precio),
    moneda: /usd|u\$s|d[oó]lar/i.test(limpiar(fila.moneda)) ? 'USD' : 'ARS',
    estado: limpiar(fila.estado),
    fotos,
    foto: fotos[0] || '',
    caracteristicas: separarCaracteristicas(fila.caracteristicas),
    descripcion: String(fila.descripcion ?? '').trim(),
  }
}

/** Evita ids repetidos aunque la planilla tenga filas duplicadas. */
function conIdsUnicos(lista) {
  const vistos = new Map()
  return lista.map((vehiculo, indice) => {
    const base = vehiculo.id || `unidad-${indice + 1}`
    const repeticiones = (vistos.get(base) || 0) + 1
    vistos.set(base, repeticiones)
    return { ...vehiculo, id: repeticiones === 1 ? base : `${base}-${repeticiones}` }
  })
}

/** Lee el catálogo: primero desde la API (al instante) y si falla, desde el CSV. */
export async function cargarCatalogo(signal) {
  const csv = urlCsv(import.meta.env.VITE_SHEET_CSV_URL)
  if (API_URL) {
    try {
      return await cargarDesdeApi(signal)
    } catch (fallo) {
      if (signal?.aborted || !csv) throw fallo
    }
  }
  return cargarDesdeCsv(signal)
}

async function conEspera(signal, tarea) {
  const control = new AbortController()
  const temporizador = setTimeout(() => control.abort(), ESPERA_MAXIMA)
  const abortar = () => control.abort()
  if (signal) {
    if (signal.aborted) control.abort()
    else signal.addEventListener('abort', abortar)
  }
  try {
    return await tarea(control.signal)
  } catch (fallo) {
    if (fallo?.name === 'AbortError' && !signal?.aborted) {
      throw new Error('El catálogo tardó demasiado en responder. Probá de nuevo.', {
        cause: fallo,
      })
    }
    throw fallo
  } finally {
    clearTimeout(temporizador)
    if (signal) signal.removeEventListener('abort', abortar)
  }
}

async function cargarDesdeApi(signal) {
  return conEspera(signal, async (senal) => {
    const respuesta = await fetch(`${API_URL}?action=list`, { signal: senal, cache: 'no-cache' })
    if (!respuesta.ok) throw new Error(`El catálogo respondió ${respuesta.status}.`)
    const datos = await respuesta.json()
    if (!datos?.ok || !Array.isArray(datos.vehiculos)) {
      throw new Error(datos?.error || 'Respuesta inválida del catálogo.')
    }
    return conIdsUnicos(datos.vehiculos.map(normalizar).filter(Boolean))
  })
}

async function cargarDesdeCsv(signal) {
  const url = urlCsv(import.meta.env.VITE_SHEET_CSV_URL)
  if (!url) throw new Error('Falta configurar VITE_API_URL o VITE_SHEET_CSV_URL')

  return conEspera(signal, async (senal) => {
    const respuesta = await fetch(url, { signal: senal, cache: 'no-cache' })
    if (!respuesta.ok) {
      throw new Error(
        `La planilla respondió ${respuesta.status}. Revisá que esté publicada en la web.`,
      )
    }

    const csv = await respuesta.text()
    if (!csv.trim() || /^\s*</.test(csv)) {
      throw new Error('La planilla no está publicada como CSV o no es pública.')
    }

    const { data } = Papa.parse(csv, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: columnaDe,
    })

    return conIdsUnicos(data.map(normalizar).filter(Boolean))
  })
}

export function leerCache() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CACHE) || 'null')
    if (!guardado || !Array.isArray(guardado.vehiculos) || !guardado.vehiculos.length) {
      return null
    }
    return guardado
  } catch {
    return null
  }
}

export function guardarCache(vehiculos) {
  try {
    localStorage.setItem(
      CLAVE_CACHE,
      JSON.stringify({ vehiculos, actualizado: new Date().toISOString() }),
    )
  } catch {
    /* si el navegador no permite guardar, se ignora */
  }
}

const ANIO_ACTUAL = new Date().getFullYear()

export function formatearPrecio(vehiculo) {
  if (!vehiculo?.precio) return 'Consultar precio'
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: vehiculo.moneda,
      maximumFractionDigits: 0,
    }).format(vehiculo.precio)
  } catch {
    return `${vehiculo.moneda} ${vehiculo.precio.toLocaleString('es-AR')}`
  }
}

export function formatearKm(km, anio) {
  if (!km) {
    return Number(anio) >= ANIO_ACTUAL - 1 ? '0 km' : 'Km s/d'
  }
  return `${Number(km).toLocaleString('es-AR')} km`
}

/** Link directo a una unidad (abre el detalle al entrar). */
export function enlaceUnidad(vehiculo) {
  if (typeof window === 'undefined' || !vehiculo?.id) return ''
  const url = new URL('/', window.location.origin)
  url.searchParams.set('unidad', vehiculo.id)
  return url.toString()
}

export function mensajeWhatsApp(vehiculo) {
  if (!vehiculo) return 'Hola Gordito Motors! Quiero hacer una consulta sobre el catálogo.'

  const titulo = [vehiculo.marca, vehiculo.modelo, vehiculo.anio || ''].join(' ').trim()
  const enlace = enlaceUnidad(vehiculo)
  const color = vehiculo.color && vehiculo.color !== 'Sin especificar' ? vehiculo.color : ''
  return [
    'Hola Gordito Motors! Me interesa esta unidad:',
    '',
    `*${titulo}*`,
    `• Tipo: ${vehiculo.tipo === 'moto' ? 'Moto' : 'Auto'}`,
    vehiculo.anio ? `• Año: ${vehiculo.anio}` : null,
    `• Kilometraje: ${formatearKm(vehiculo.km, vehiculo.anio)}`,
    color ? `• Color: ${color}` : null,
    `• Precio publicado: ${formatearPrecio(vehiculo)}`,
    vehiculo.id ? `• Código: #${vehiculo.id}` : null,
    enlace ? '' : null,
    enlace ? `La vi acá: ${enlace}` : null,
    '',
    '¿Sigue disponible? Me gustaría coordinar para verla.',
  ]
    .filter((linea) => typeof linea === 'string')
    .join('\n')
}

export function enlaceWhatsApp(vehiculo) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensajeWhatsApp(vehiculo))}`
}

/** Compara sin acentos ni mayúsculas para que "citroen" encuentre "Citroën". */
export function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}
