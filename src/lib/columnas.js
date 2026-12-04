/**
 * Columnas del catálogo y sinónimos aceptados en la planilla o en el Excel.
 * Así el cliente puede usar "Año", "Kilometraje" o "Fotos" y la app lo entiende.
 */
export const COLUMNAS = [
  'id',
  'tipo',
  'marca',
  'modelo',
  'anio',
  'km',
  'color',
  'precio',
  'moneda',
  'estado',
  'caracteristicas',
  'foto_url',
  'descripcion',
  'visible',
]

export const TITULOS = {
  id: 'ID',
  tipo: 'Tipo',
  marca: 'Marca',
  modelo: 'Modelo',
  anio: 'Año',
  km: 'Km',
  color: 'Color',
  precio: 'Precio',
  moneda: 'Moneda',
  estado: 'Estado',
  caracteristicas: 'Características',
  foto_url: 'Fotos',
  descripcion: 'Descripción',
  visible: 'Visible',
}

const SINONIMOS = {
  id: ['id', 'codigo', 'cod', 'nro', 'numero', 'n'],
  tipo: ['tipo', 'categoria', 'rubro', 'clase'],
  marca: ['marca'],
  modelo: ['modelo', 'version', 'vehiculo', 'unidad', 'descripcion del vehiculo'],
  anio: ['anio', 'ano', 'año', 'modelo anio', 'year'],
  km: ['km', 'kms', 'kilometraje', 'kilometros', 'kilometro'],
  color: ['color'],
  precio: ['precio', 'valor', 'importe', 'precio venta', 'precio de venta'],
  moneda: ['moneda', 'divisa'],
  estado: ['estado', 'condicion', 'situacion'],
  caracteristicas: ['caracteristicas', 'equipamiento', 'extras', 'detalles', 'features'],
  foto_url: ['foto_url', 'foto', 'fotos', 'imagen', 'imagenes', 'foto url', 'url foto'],
  descripcion: ['descripcion', 'observaciones', 'obs', 'comentarios', 'notas'],
  visible: ['visible', 'publicado', 'mostrar', 'activo'],
}

const sinAcentos = (valor) =>
  String(valor ?? '')
    .replace(/\uFEFF/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[_.:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const INDICE = new Map()
for (const [columna, lista] of Object.entries(SINONIMOS)) {
  for (const sinonimo of lista) INDICE.set(sinAcentos(sinonimo), columna)
}

/** Devuelve el nombre interno de la columna, o el título original en minúsculas. */
export function columnaDe(titulo) {
  const clave = sinAcentos(titulo)
  return INDICE.get(clave) || clave.replace(/ /g, '_')
}

export function esColumnaConocida(titulo) {
  return INDICE.has(sinAcentos(titulo))
}
