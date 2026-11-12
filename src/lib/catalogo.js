import Papa from 'papaparse'

const CLAVE_CACHE = 'gordito:catalogo:v1'

export const WHATSAPP =
  String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '') || '5493515999008'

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

  // URL de publicación tipo /pubhtml (ej: .../spreadsheets/d/e/ID/pubhtml)
  const coincidenciaPub = raw.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)/)
  if (coincidenciaPub) {
    const gid = (raw.match(/[#&?]gid=(\d+)/) || [])[1] || '0'
    return `https://docs.google.com/spreadsheets/d/e/${coincidenciaPub[1]}/pub?output=csv&gid=${gid}`
  }

  // URL normal de Google Sheets (ej: .../spreadsheets/d/ID/edit?gid=0)
  const coincidencia = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/)
  if (!coincidencia) return raw
  const gid = (raw.match(/[#&?]gid=(\d+)/) || [])[1] || '0'
  return `https://docs.google.com/spreadsheets/d/${coincidencia[1]}/export?format=csv&gid=${gid}`
}

const numero = (valor) => {
  const digitos = String(valor ?? '').replace(/[^\d]/g, '')
  return digitos ? Number(digitos) : 0
}

function normalizarFoto(valor) {
  const url = String(valor ?? '')
    .split('|')[0]
    .trim()
  if (url.startsWith('//')) return `https:${url}`
  return url
}

function normalizar(fila, indice) {
  const visible = limpiar(fila.visible).toUpperCase()
  if (visible === 'NO' || visible === 'N' || visible === '0') return null

  const marca = limpiar(fila.marca)
  const modelo = limpiar(fila.modelo)
  if (!marca && !modelo) return null

  const tipoTexto = limpiar(fila.tipo).toLowerCase()
  const km = numero(fila.km)
  const estado = limpiar(fila.estado) || (km === 0 ? '0 KM' : 'Disponible')

  return {
    id: limpiar(fila.id) || `unidad-${indice + 1}`,
    tipo: tipoTexto.includes('moto') ? 'moto' : 'auto',
    marca,
    modelo: modelo || 'Sin modelo',
    anio: numero(fila.anio),
    km,
    color: limpiar(fila.color) || 'Sin especificar',
    precio: numero(fila.precio),
    moneda: /usd|u\$s|d[oó]lar/i.test(limpiar(fila.moneda)) ? 'USD' : 'ARS',
    estado,
    foto: normalizarFoto(fila.foto_url || fila.foto),
    descripcion: limpiar(fila.descripcion),
  }
}

export async function cargarCatalogo(signal) {
  const url = urlCsv(import.meta.env.VITE_SHEET_CSV_URL)
  if (!url) throw new Error('Falta configurar VITE_SHEET_CSV_URL')

  const respuesta = await fetch(url, { signal, cache: 'no-store' })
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
    transformHeader: (encabezado) =>
      encabezado.replace(/^\uFEFF/, '').trim().toLowerCase(),
  })

  const vehiculos = data
    .map(normalizar)
    .filter(Boolean)
    .filter((vehiculo) => vehiculo.marca || vehiculo.modelo)

  if (!vehiculos.length) {
    throw new Error('La planilla no tiene unidades visibles.')
  }

  return vehiculos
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

export function formatearKm(km) {
  if (!km) return '0 km'
  return `${Number(km).toLocaleString('es-AR')} km`
}

export function etiquetaTipo(tipo) {
  return tipo === 'moto' ? 'Moto' : 'Auto'
}

export function enlaceWhatsApp(vehiculo) {
  const mensaje = vehiculo
    ? `Hola Gordito Motors! Me interesa el ${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.anio}. ¿Sigue disponible? ¿Me pasás el precio actualizado?`
    : 'Hola Gordito Motors! Quiero hacer una consulta sobre el catálogo.'
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`
}

export function enlaceUnidad(id) {
  if (typeof window === 'undefined') return ''
  const url = new URL(window.location.href)
  url.hash = ''
  if (id) url.searchParams.set('unidad', id)
  else url.searchParams.delete('unidad')
  return url.toString()
}

/** Compara sin acentos ni mayúsculas para que "citroen" encuentre "Citroën". */
export function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function fechaCorta(iso) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}
