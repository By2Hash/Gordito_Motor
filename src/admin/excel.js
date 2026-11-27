import { COLUMNAS, TITULOS, columnaDe, esColumnaConocida } from '../lib/columnas'

const cargarExcelJS = () => import('exceljs').then((m) => m.default ?? m)

/** Convierte cualquier valor de celda de ExcelJS (fórmulas, links, texto enriquecido) a texto. */
function valorCelda(valor) {
  if (valor === null || valor === undefined) return ''
  if (valor instanceof Date) return String(valor.getFullYear())
  if (typeof valor === 'object') {
    if (Array.isArray(valor.richText)) return valor.richText.map((t) => t.text).join('')
    if (valor.hyperlink && !valor.text) return valor.hyperlink
    if (valor.text !== undefined) return valorCelda(valor.text)
    if (valor.result !== undefined) return valorCelda(valor.result)
    if (valor.error) return ''
    return ''
  }
  return String(valor).trim()
}

function filasDeHoja(hoja) {
  const filas = []
  hoja.eachRow({ includeEmpty: false }, (fila) => {
    const valores = []
    fila.eachCell({ includeEmpty: true }, (celda, columna) => {
      valores[columna - 1] = valorCelda(celda.value)
    })
    filas.push(Array.from(valores, (v) => v ?? ''))
  })
  return filas
}

/** Busca la fila de títulos: la primera que tenga al menos "marca" o "modelo" y otra columna conocida. */
function indiceEncabezado(filas) {
  for (let i = 0; i < Math.min(filas.length, 30); i++) {
    const columnas = filas[i].map(columnaDe)
    const conocidas = filas[i].filter(esColumnaConocida).length
    if ((columnas.includes('marca') || columnas.includes('modelo')) && conocidas >= 2) return i
  }
  return -1
}

/**
 * Lee un .xlsx y devuelve { vehiculos, columnas, hoja }.
 * Acepta títulos en castellano ("Año", "Kilometraje") y filas de sección "AUTOS" / "MOTOS".
 */
export async function leerExcel(archivo) {
  const ExcelJS = await cargarExcelJS()
  const libro = new ExcelJS.Workbook()
  try {
    await libro.xlsx.load(await archivo.arrayBuffer())
  } catch (fallo) {
    throw new Error('No se pudo abrir el archivo. Tiene que ser un Excel .xlsx.', { cause: fallo })
  }

  for (const hoja of libro.worksheets) {
    const filas = filasDeHoja(hoja)
    const inicio = indiceEncabezado(filas)
    if (inicio < 0) continue

    const columnas = filas[inicio].map(columnaDe)
    const presentes = new Set(columnas.filter((c) => COLUMNAS.includes(c)))
    let tipoSeccion = ''
    const vehiculos = []

    for (const fila of filas.slice(inicio + 1)) {
      const llenas = fila.filter((v) => v !== '')
      if (!llenas.length) continue

      // Filas de sección tipo "AUTOS" o "MOTOS" que marcan el tipo de lo que sigue.
      if (llenas.length === 1 && /^(autos?|motos?)$/i.test(llenas[0])) {
        tipoSeccion = /moto/i.test(llenas[0]) ? 'moto' : 'auto'
        continue
      }
      // Encabezado repetido dentro de la hoja.
      if (fila.map(columnaDe).join() === columnas.join()) continue

      const v = {}
      columnas.forEach((columna, i) => {
        if (COLUMNAS.includes(columna) && v[columna] === undefined) v[columna] = fila[i] ?? ''
      })
      if (!v.marca && !v.modelo) continue
      if (!presentes.has('tipo') && tipoSeccion) v.tipo = tipoSeccion
      vehiculos.push(v)
    }

    if (tipoSeccion) presentes.add('tipo')
    return { vehiculos, columnas: [...presentes], hoja: hoja.name }
  }

  throw new Error(
    'No encontramos la fila de títulos. El Excel tiene que tener al menos las columnas "Marca" y "Modelo".',
  )
}

const clave = (v) =>
  [v.marca, v.modelo, v.anio]
    .map((x) => String(x ?? '').toUpperCase().replace(/\s+/g, ' ').trim())
    .join('|')

const CAMPOS_COMPARABLES = COLUMNAS.filter((c) => c !== 'id')

const igual = (a, b, campo) => {
  const limpiar = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().toUpperCase()
  if (['anio', 'km', 'precio'].includes(campo)) {
    return limpiar(a).replace(/\D/g, '') === limpiar(b).replace(/\D/g, '')
  }
  if (campo === 'visible') return (limpiar(a) || 'SI') === (limpiar(b) || 'SI')
  if (campo === 'tipo') return (limpiar(a) || 'AUTO') === (limpiar(b) || 'AUTO')
  if (campo === 'moneda') return (limpiar(a) || 'ARS') === (limpiar(b) || 'ARS')
  if (campo === 'foto_url' || campo === 'caracteristicas') {
    const partes = (x) => limpiar(x).split(/\s*[|;]\s*/).filter(Boolean).join('|')
    return partes(a) === partes(b)
  }
  return limpiar(a) === limpiar(b)
}

/**
 * Compara el Excel con el catálogo actual.
 * Las columnas que el Excel no trae (por ejemplo, fotos) se conservan de la unidad existente.
 */
export function compararConActual(importados, columnas, actuales) {
  const porId = new Map(actuales.map((v) => [String(v.id), v]))
  const porClave = new Map(actuales.map((v) => [clave(v), v]))
  const usados = new Set()

  const resultado = importados.map((fila) => {
    let previo = fila.id ? porId.get(String(fila.id).trim()) : undefined
    if (!previo && !fila.id) previo = porClave.get(clave(fila))
    if (previo && usados.has(previo.id)) previo = undefined
    if (previo) usados.add(previo.id)

    const combinado = { ...(previo || {}) }
    for (const columna of columnas) combinado[columna] = fila[columna] ?? ''
    if (previo) combinado.id = previo.id
    else if (fila.id) combinado.id = String(fila.id).trim()

    const cambios = previo
      ? CAMPOS_COMPARABLES.filter((c) => !igual(previo[c], combinado[c], c))
      : []
    const estado = !previo ? 'nuevo' : cambios.length ? 'modificado' : 'igual'
    return { vehiculo: combinado, estado, cambios }
  })

  const eliminados = actuales.filter((v) => !usados.has(v.id))
  return {
    filas: resultado,
    eliminados,
    nuevos: resultado.filter((r) => r.estado === 'nuevo').length,
    modificados: resultado.filter((r) => r.estado === 'modificado').length,
    iguales: resultado.filter((r) => r.estado === 'igual').length,
  }
}

/** Descarga el catálogo actual como Excel, con los mismos títulos que entiende la importación. */
export async function exportarExcel(vehiculos) {
  const ExcelJS = await cargarExcelJS()
  const libro = new ExcelJS.Workbook()
  libro.creator = 'Gordito Motors'
  const hoja = libro.addWorksheet('Catálogo', { views: [{ state: 'frozen', ySplit: 1 }] })

  hoja.columns = COLUMNAS.map((c) => ({
    header: TITULOS[c],
    key: c,
    width: { modelo: 34, caracteristicas: 40, foto_url: 50, descripcion: 50 }[c] || 14,
  }))

  for (const v of vehiculos) {
    const fila = {}
    for (const c of COLUMNAS) {
      const valor = v[c] ?? ''
      fila[c] = ['anio', 'km', 'precio'].includes(c) && valor !== '' ? Number(String(valor).replace(/\D/g, '')) || 0 : valor
    }
    hoja.addRow(fila)
  }

  const encabezado = hoja.getRow(1)
  encabezado.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  encabezado.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEF4B12' } }
  hoja.getColumn('precio').numFmt = '#,##0'
  hoja.getColumn('km').numFmt = '#,##0'
  hoja.autoFilter = { from: 'A1', to: { row: 1, column: COLUMNAS.length } }

  const buffer = await libro.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(blob)
  enlace.download = `gordito-catalogo-${new Date().toISOString().slice(0, 10)}.xlsx`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 2000)
}
