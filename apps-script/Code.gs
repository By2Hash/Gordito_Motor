/**
 * Gordito Motors — API del catálogo (Google Apps Script).
 *
 * Se pega dentro de la planilla de Google Sheets (Extensiones → Apps Script)
 * y se implementa como "Aplicación web". La planilla sigue siendo la base de
 * datos: lo que se carga desde el panel /admin aparece en la planilla y lo que
 * se edita a mano en la planilla aparece en la web.
 *
 * Propiedades del script (Configuración del proyecto → Propiedades del script):
 *   ADMIN_PASSWORD  (obligatoria) contraseña del panel de administración.
 *   SHEET_NAME      (opcional)    nombre de la pestaña. Por defecto, la primera.
 *   PHOTOS_FOLDER_ID(opcional)    carpeta de Drive para las fotos. Si no está,
 *                                 se crea "Gordito Motors - Fotos" sola.
 */

var COLUMNAS = [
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
  'actualizado',
];

var NOMBRE_CARPETA = 'Gordito Motors - Fotos';
var MAX_FOTO_BYTES = 8 * 1024 * 1024;
var MAX_INTENTOS = 8;

/* ------------------------------------------------------------------ */
/* Entradas HTTP                                                      */
/* ------------------------------------------------------------------ */

/** GET público: devuelve solo las unidades visibles (lo usa el catálogo). */
function doGet(e) {
  try {
    var accion = (e && e.parameter && e.parameter.action) || 'list';
    if (accion !== 'list') return responder({ ok: false, error: 'Acción no válida' });
    var vehiculos = leerTodos_().filter(function (v) {
      return esVisible_(v.visible);
    });
    return responder({ ok: true, vehiculos: vehiculos });
  } catch (error) {
    return responder({ ok: false, error: String(error && error.message ? error.message : error) });
  }
}

/** POST del panel: todas las acciones requieren contraseña. */
function doPost(e) {
  try {
    var cuerpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    verificarClave_(cuerpo.password);

    switch (cuerpo.action) {
      case 'login':
        return responder({ ok: true });
      case 'list':
        return responder({ ok: true, vehiculos: leerTodos_() });
      case 'create':
        return responder({ ok: true, vehiculo: conBloqueo_(function () { return crear_(cuerpo.vehiculo); }) });
      case 'update':
        return responder({ ok: true, vehiculo: conBloqueo_(function () { return actualizar_(cuerpo.vehiculo); }) });
      case 'delete':
        conBloqueo_(function () { borrar_(cuerpo.id); });
        return responder({ ok: true });
      case 'upload':
        return responder({ ok: true, url: subirFoto_(cuerpo) });
      case 'replaceAll':
        return responder({ ok: true, resumen: conBloqueo_(function () { return reemplazarTodo_(cuerpo.vehiculos); }) });
      default:
        return responder({ ok: false, error: 'Acción no válida' });
    }
  } catch (error) {
    return responder({ ok: false, error: String(error && error.message ? error.message : error) });
  }
}

function responder(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

/* ------------------------------------------------------------------ */
/* Seguridad                                                          */
/* ------------------------------------------------------------------ */

function verificarClave_(clave) {
  var esperada = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!esperada) throw new Error('Falta configurar ADMIN_PASSWORD en las propiedades del script.');

  var cache = CacheService.getScriptCache();
  var fallos = Number(cache.get('fallos') || 0);
  if (fallos >= MAX_INTENTOS) {
    throw new Error('Demasiados intentos fallidos. Esperá 10 minutos y probá de nuevo.');
  }

  if (String(clave || '') !== esperada) {
    cache.put('fallos', String(fallos + 1), 600);
    throw new Error('Contraseña incorrecta.');
  }
}

function conBloqueo_(fn) {
  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);
  try {
    return fn();
  } finally {
    bloqueo.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/* Planilla                                                           */
/* ------------------------------------------------------------------ */

function hoja_() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var nombre = PropertiesService.getScriptProperties().getProperty('SHEET_NAME');
  var hoja = nombre ? libro.getSheetByName(nombre) : libro.getSheets()[0];
  if (!hoja) throw new Error('No se encontró la pestaña "' + nombre + '".');
  return hoja;
}

/** Devuelve { nombreColumna: índice } y agrega las columnas que falten. */
function encabezados_(hoja) {
  var ultimaColumna = Math.max(hoja.getLastColumn(), 1);
  var fila = hoja.getRange(1, 1, 1, ultimaColumna).getValues()[0];
  var mapa = {};
  fila.forEach(function (titulo, i) {
    var clave = String(titulo || '').trim().toLowerCase();
    if (clave && mapa[clave] === undefined) mapa[clave] = i;
  });

  var siguiente = fila.filter(function (t) { return String(t || '').trim(); }).length
    ? ultimaColumna
    : 0;
  COLUMNAS.forEach(function (columna) {
    if (mapa[columna] === undefined) {
      hoja.getRange(1, siguiente + 1).setValue(columna);
      mapa[columna] = siguiente;
      siguiente += 1;
    }
  });
  return mapa;
}

function leerTodos_() {
  var hoja = hoja_();
  var mapa = encabezados_(hoja);
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < 2) return [];

  var ancho = hoja.getLastColumn();
  var valores = hoja.getRange(2, 1, ultimaFila - 1, ancho).getValues();
  return valores
    .map(function (fila) { return filaAObjeto_(fila, mapa); })
    .filter(function (v) { return v.marca || v.modelo; });
}

function filaAObjeto_(fila, mapa) {
  var v = {};
  COLUMNAS.forEach(function (columna) {
    var valor = fila[mapa[columna]];
    if (valor instanceof Date) valor = valor.toISOString();
    v[columna] = valor === undefined || valor === null ? '' : String(valor).trim();
  });
  return v;
}

function objetoAFila_(v, mapa, ancho, filaPrevia) {
  var fila = filaPrevia ? filaPrevia.slice() : [];
  while (fila.length < ancho) fila.push('');
  COLUMNAS.forEach(function (columna) {
    fila[mapa[columna]] = v[columna] === undefined ? '' : v[columna];
  });
  return fila;
}

function buscarFila_(hoja, mapa, id) {
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < 2) return -1;
  var ids = hoja.getRange(2, mapa.id + 1, ultimaFila - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(id).trim()) return i + 2;
  }
  return -1;
}

function siguienteId_(hoja, mapa) {
  var ultimaFila = hoja.getLastRow();
  if (ultimaFila < 2) return '1';
  var ids = hoja.getRange(2, mapa.id + 1, ultimaFila - 1, 1).getValues();
  var maximo = 0;
  ids.forEach(function (fila) {
    var n = Number(String(fila[0]).replace(/[^\d]/g, ''));
    if (n > maximo) maximo = n;
  });
  return String(maximo + 1);
}

/* ------------------------------------------------------------------ */
/* Validación                                                         */
/* ------------------------------------------------------------------ */

function soloNumero_(valor) {
  var digitos = String(valor === undefined || valor === null ? '' : valor).replace(/[^\d]/g, '');
  return digitos ? Number(digitos) : '';
}

function texto_(valor, maximo) {
  return String(valor === undefined || valor === null ? '' : valor)
    .replace(/[\r\n]+/g, maximo > 500 ? '\n' : ' ')
    .trim()
    .slice(0, maximo || 200);
}

/** Evita que un texto se interprete como fórmula al escribirlo en Sheets. */
function seguro_(valor) {
  var s = String(valor);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function esVisible_(valor) {
  var s = String(valor || '').trim().toUpperCase();
  return !(s === 'NO' || s === 'N' || s === '0' || s === 'FALSE');
}

function limpiarVehiculo_(entrada) {
  entrada = entrada || {};
  var marca = texto_(entrada.marca, 60).toUpperCase();
  var modelo = texto_(entrada.modelo, 120).toUpperCase();
  if (!marca && !modelo) throw new Error('La unidad necesita al menos marca o modelo.');

  var fotos = []
    .concat(entrada.fotos || String(entrada.foto_url || '').split('|'))
    .map(function (u) { return String(u || '').trim(); })
    .filter(function (u) { return /^https:\/\//i.test(u); })
    .slice(0, 20);

  var caracteristicas = []
    .concat(entrada.caracteristicas || [])
    .join(';')
    .split(/[;\n]/)
    .map(function (c) { return texto_(c, 80); })
    .filter(Boolean)
    .slice(0, 40);

  var tipo = String(entrada.tipo || '').toLowerCase().indexOf('moto') >= 0 ? 'moto' : 'auto';
  var moneda = /usd|u\$s|d[oó]lar/i.test(String(entrada.moneda || '')) ? 'USD' : 'ARS';

  return {
    id: texto_(entrada.id, 40),
    tipo: tipo,
    marca: seguro_(marca),
    modelo: seguro_(modelo),
    anio: soloNumero_(entrada.anio),
    km: soloNumero_(entrada.km),
    color: seguro_(texto_(entrada.color, 60).toUpperCase()),
    precio: soloNumero_(entrada.precio),
    moneda: moneda,
    estado: seguro_(texto_(entrada.estado, 60)),
    caracteristicas: seguro_(caracteristicas.join('; ')),
    foto_url: fotos.join(' | '),
    descripcion: seguro_(texto_(entrada.descripcion, 2000)),
    visible: esVisible_(entrada.visible) ? 'SI' : 'NO',
    actualizado: new Date().toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Acciones                                                           */
/* ------------------------------------------------------------------ */

function crear_(entrada) {
  var hoja = hoja_();
  var mapa = encabezados_(hoja);
  var v = limpiarVehiculo_(entrada);
  if (!v.id || buscarFila_(hoja, mapa, v.id) > 0) v.id = siguienteId_(hoja, mapa);
  hoja.appendRow(objetoAFila_(v, mapa, hoja.getLastColumn()));
  return v;
}

function actualizar_(entrada) {
  var hoja = hoja_();
  var mapa = encabezados_(hoja);
  var v = limpiarVehiculo_(entrada);
  if (!v.id) throw new Error('Falta el id de la unidad.');

  var numeroFila = buscarFila_(hoja, mapa, v.id);
  if (numeroFila < 0) throw new Error('La unidad ya no existe en la planilla. Recargá la lista.');

  var ancho = hoja.getLastColumn();
  var rango = hoja.getRange(numeroFila, 1, 1, ancho);
  var previa = rango.getValues()[0];
  var fotosPrevias = String(previa[mapa.foto_url] || '').split('|');

  rango.setValues([objetoAFila_(v, mapa, ancho, previa)]);
  borrarFotosHuerfanas_(fotosPrevias, v.foto_url.split('|'));
  return v;
}

function borrar_(id) {
  var hoja = hoja_();
  var mapa = encabezados_(hoja);
  var numeroFila = buscarFila_(hoja, mapa, id);
  if (numeroFila < 0) return;
  var fotos = String(hoja.getRange(numeroFila, mapa.foto_url + 1).getValue() || '').split('|');
  hoja.deleteRow(numeroFila);
  borrarFotosHuerfanas_(fotos, []);
}

/** Reemplaza todo el catálogo (importación desde Excel). */
function reemplazarTodo_(entradas) {
  if (!Array.isArray(entradas)) throw new Error('No llegaron unidades para importar.');
  if (entradas.length > 2000) throw new Error('Demasiadas filas (máximo 2000).');

  var hoja = hoja_();
  var mapa = encabezados_(hoja);
  var previos = leerTodos_();
  var ancho = hoja.getLastColumn();

  var usados = {};
  var maximo = 0;
  var limpios = entradas.map(function (entrada) { return limpiarVehiculo_(entrada); });
  limpios.forEach(function (v) {
    var n = Number(String(v.id).replace(/[^\d]/g, ''));
    if (n > maximo) maximo = n;
  });
  limpios.forEach(function (v) {
    if (!v.id || usados[v.id]) {
      maximo += 1;
      v.id = String(maximo);
    }
    usados[v.id] = true;
  });

  var ultimaFila = hoja.getLastRow();
  if (ultimaFila > 1) hoja.getRange(2, 1, ultimaFila - 1, ancho).clearContent();
  if (limpios.length) {
    var filas = limpios.map(function (v) { return objetoAFila_(v, mapa, ancho); });
    hoja.getRange(2, 1, filas.length, ancho).setValues(filas);
  }

  var fotosNuevas = [];
  limpios.forEach(function (v) { fotosNuevas = fotosNuevas.concat(v.foto_url.split('|')); });
  var fotosViejas = [];
  previos.forEach(function (v) { fotosViejas = fotosViejas.concat(String(v.foto_url).split('|')); });
  borrarFotosHuerfanas_(fotosViejas, fotosNuevas);

  return { total: limpios.length, anteriores: previos.length };
}

/* ------------------------------------------------------------------ */
/* Fotos en Google Drive                                              */
/* ------------------------------------------------------------------ */

function carpetaFotos_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('PHOTOS_FOLDER_ID');
  if (id) {
    try {
      return DriveApp.getFolderById(id);
    } catch (error) {
      /* la carpeta se borró: se crea otra */
    }
  }
  var carpeta = DriveApp.createFolder(NOMBRE_CARPETA);
  props.setProperty('PHOTOS_FOLDER_ID', carpeta.getId());
  return carpeta;
}

function subirFoto_(cuerpo) {
  var tipo = String(cuerpo.mimeType || 'image/jpeg');
  if (!/^image\/(jpeg|png|webp)$/.test(tipo)) throw new Error('Formato de foto no admitido.');

  var bytes = Utilities.base64Decode(String(cuerpo.data || ''));
  if (!bytes.length) throw new Error('La foto llegó vacía.');
  if (bytes.length > MAX_FOTO_BYTES) throw new Error('La foto es demasiado pesada.');

  var nombre = texto_(cuerpo.nombre || 'foto', 80).replace(/[^\w.\- ]+/g, '_') || 'foto';
  var archivo = carpetaFotos_().createFile(Utilities.newBlob(bytes, tipo, nombre));
  archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://lh3.googleusercontent.com/d/' + archivo.getId() + '=w1600';
}

function idDrive_(url) {
  var m = String(url || '').match(/googleusercontent\.com\/d\/([\w-]+)/) ||
    String(url || '').match(/[?&]id=([\w-]+)/) ||
    String(url || '').match(/\/file\/d\/([\w-]+)/);
  return m ? m[1] : '';
}

/** Manda a la papelera las fotos que ya no usa ninguna unidad (solo de nuestra carpeta). */
function borrarFotosHuerfanas_(antes, despues) {
  var siguen = {};
  despues.forEach(function (u) {
    var id = idDrive_(u);
    if (id) siguen[id] = true;
  });

  var carpetaId = PropertiesService.getScriptProperties().getProperty('PHOTOS_FOLDER_ID');
  if (!carpetaId) return;

  antes.forEach(function (u) {
    var id = idDrive_(u);
    if (!id || siguen[id]) return;
    try {
      var archivo = DriveApp.getFileById(id);
      var padres = archivo.getParents();
      while (padres.hasNext()) {
        if (padres.next().getId() === carpetaId) {
          archivo.setTrashed(true);
          return;
        }
      }
    } catch (error) {
      /* la foto ya no existe o no es nuestra: se ignora */
    }
  });
}

/** Ejecutar una vez desde el editor para autorizar permisos y crear las columnas. */
function configurar() {
  encabezados_(hoja_());
  carpetaFotos_();
  Logger.log('Listo. Columnas verificadas y carpeta de fotos creada.');
}
