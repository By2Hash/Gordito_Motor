import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { apiConfigurada, guardarClave, leerClave, llamar } from './api'
import { prepararFoto } from './imagenes'
import { compararConActual, exportarExcel, leerExcel } from './excel'
import {
  formatearPrecio,
  normalizarTexto,
  separarCaracteristicas,
  separarFotos,
} from '../lib/catalogo'
import { TITULOS } from '../lib/columnas'
import './Admin.css'

const SUGERENCIAS = [
  'Único dueño',
  'GNC',
  'Nafta',
  'Diésel',
  'Caja automática',
  'Caja manual',
  'Aire acondicionado',
  'Dirección asistida',
  'Vidrios eléctricos',
  'Cierre centralizado',
  'Airbags',
  'ABS',
  'Service al día',
  'Papeles al día',
  'Acepta permuta',
  'Financiación',
]

const VACIO = {
  id: '',
  tipo: 'auto',
  marca: '',
  modelo: '',
  anio: '',
  km: '',
  color: '',
  precio: '',
  moneda: 'ARS',
  estado: '',
  caracteristicas: [],
  fotos: [],
  descripcion: '',
  visible: 'SI',
}

const esVisible = (v) => !/^(no|n|0|false)$/i.test(String(v.visible ?? '').trim())

/** Pasa una fila cruda de la planilla al formato del formulario. */
function aFormulario(v) {
  return {
    ...VACIO,
    ...v,
    tipo: /moto/i.test(v.tipo) ? 'moto' : 'auto',
    moneda: /usd/i.test(v.moneda) ? 'USD' : 'ARS',
    visible: esVisible(v) ? 'SI' : 'NO',
    caracteristicas: separarCaracteristicas(v.caracteristicas),
    fotos: separarFotos(v.foto_url),
  }
}

function aFila(form) {
  return {
    ...form,
    caracteristicas: form.caracteristicas.join('; '),
    foto_url: form.fotos.join(' | '),
  }
}

const precioDeFila = (v) =>
  formatearPrecio({
    precio: Number(String(v.precio).replace(/\D/g, '')) || 0,
    moneda: /usd/i.test(v.moneda) ? 'USD' : 'ARS',
  })

/* -------------------------------------------------------------------------- */

export default function Admin() {
  const [clave, setClave] = useState(leerClave)
  const [vehiculos, setVehiculos] = useState([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState(null)
  const [editando, setEditando] = useState(null)
  const [borrando, setBorrando] = useState(null)
  const [importacion, setImportacion] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const inputExcel = useRef(null)

  useEffect(() => {
    document.title = 'Administración | Gordito Motors'
  }, [])

  const avisar = useCallback((texto, tipo = 'ok') => {
    setAviso({ texto, tipo, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(null), 4500)
    return () => clearTimeout(t)
  }, [aviso])

  const salir = useCallback(() => {
    guardarClave('')
    setClave('')
    setVehiculos([])
  }, [])

  const manejarError = useCallback(
    (fallo) => {
      if (fallo?.esClave) {
        salir()
        return
      }
      avisar(fallo?.message || 'Ocurrió un error.', 'error')
    },
    [avisar, salir],
  )

  const recargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const { vehiculos: lista } = await llamar('list')
      setVehiculos(lista)
    } catch (fallo) {
      if (fallo?.esClave) salir()
      else setError(fallo.message)
    } finally {
      setCargando(false)
    }
  }, [salir])

  useEffect(() => {
    // Carga inicial al tener la clave: es una sincronización con el servidor.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (clave) recargar()
  }, [clave, recargar])

  const filtrados = useMemo(() => {
    const q = normalizarTexto(busqueda)
    const lista = [...vehiculos].reverse()
    if (!q) return lista
    return lista.filter((v) =>
      normalizarTexto(`${v.id} ${v.marca} ${v.modelo} ${v.anio} ${v.color}`).includes(q),
    )
  }, [vehiculos, busqueda])

  const guardar = async (form) => {
    const accion = form.id ? 'update' : 'create'
    const { vehiculo } = await llamar(accion, { vehiculo: aFila(form) })
    setVehiculos((lista) =>
      accion === 'create'
        ? [...lista, vehiculo]
        : lista.map((v) => (String(v.id) === String(vehiculo.id) ? vehiculo : v)),
    )
    setEditando(null)
    avisar(accion === 'create' ? 'Unidad publicada en el catálogo.' : 'Cambios guardados.')
  }

  const alternarVisible = async (v) => {
    const form = aFormulario(v)
    form.visible = esVisible(v) ? 'NO' : 'SI'
    try {
      const { vehiculo } = await llamar('update', { vehiculo: aFila(form) })
      setVehiculos((lista) => lista.map((x) => (x.id === vehiculo.id ? vehiculo : x)))
      avisar(form.visible === 'SI' ? 'La unidad ya se ve en el catálogo.' : 'Unidad oculta del catálogo.')
    } catch (fallo) {
      manejarError(fallo)
    }
  }

  const confirmarBorrado = async () => {
    const v = borrando
    try {
      await llamar('delete', { id: v.id })
      setVehiculos((lista) => lista.filter((x) => x.id !== v.id))
      setBorrando(null)
      avisar('Unidad eliminada.')
    } catch (fallo) {
      setBorrando(null)
      manejarError(fallo)
    }
  }

  const elegirExcel = async (evento) => {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    try {
      const { vehiculos: importados, columnas, hoja } = await leerExcel(archivo)
      const comparacion = compararConActual(importados, columnas, vehiculos)
      setImportacion({ ...comparacion, columnas, hoja, archivo: archivo.name })
    } catch (fallo) {
      avisar(fallo.message, 'error')
    }
  }

  const aplicarImportacion = async () => {
    const lista = importacion.filas.map((f) => f.vehiculo)
    await llamar('replaceAll', { vehiculos: lista })
    setImportacion(null)
    avisar(`Catálogo actualizado desde el Excel: ${lista.length} unidades.`)
    await recargar()
  }

  const descargar = async () => {
    try {
      await exportarExcel(vehiculos)
    } catch (fallo) {
      avisar(fallo.message || 'No se pudo generar el Excel.', 'error')
    }
  }

  if (!apiConfigurada) return <SinConfigurar />
  if (!clave) return <Login onIngresar={setClave} />

  return (
    <div className="ux ad">
      <header className="ad-hd">
        <div className="ad-wrap ad-hd-in">
          <a href="/" className="ad-logo" aria-label="Ver el catálogo">
            <img src="/logo.png" alt="Gordito Motors" />
          </a>
          <span className="ad-badge">Administración</span>
          <div className="ad-hd-actions">
            <a className="ad-btn ad-btn-ghost" href="/" target="_blank" rel="noreferrer">
              <Eye size={16} />
              <span>Ver catálogo</span>
            </a>
            <button type="button" className="ad-btn ad-btn-ghost" onClick={salir}>
              <LogOut size={16} />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="ad-wrap ad-main">
        <div className="ad-title">
          <div>
            <h1>Unidades</h1>
            <p>
              {vehiculos.length} en la planilla · {vehiculos.filter(esVisible).length} visibles en
              la web
            </p>
          </div>
          <button type="button" className="ad-btn ad-btn-primary" onClick={() => setEditando({ ...VACIO })}>
            <Plus size={18} />
            Nueva unidad
          </button>
        </div>

        <div className="ad-toolbar">
          <label className="ad-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar por marca, modelo, año o código"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>
          <button type="button" className="ad-btn" onClick={() => inputExcel.current?.click()}>
            <Upload size={16} />
            Importar Excel
          </button>
          <button type="button" className="ad-btn" onClick={descargar} disabled={!vehiculos.length}>
            <Download size={16} />
            Descargar Excel
          </button>
          <button
            type="button"
            className="ad-btn ad-btn-icon"
            onClick={recargar}
            aria-label="Recargar desde la planilla"
            title="Recargar desde la planilla"
            disabled={cargando}
          >
            <RefreshCw size={16} className={cargando ? 'ad-spin' : ''} />
          </button>
          <input
            ref={inputExcel}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            hidden
            onChange={elegirExcel}
          />
        </div>

        {error && (
          <div className="ad-alert" role="alert">
            {error}
            <button type="button" className="ad-btn ad-btn-sm" onClick={recargar}>
              Reintentar
            </button>
          </div>
        )}

        {cargando && !vehiculos.length ? (
          <p className="ad-empty">Cargando unidades…</p>
        ) : !filtrados.length ? (
          <p className="ad-empty">
            {busqueda ? 'No hay unidades que coincidan con la búsqueda.' : 'Todavía no hay unidades cargadas.'}
          </p>
        ) : (
          <ul className="ad-list">
            {filtrados.map((v) => {
              const foto = separarFotos(v.foto_url)[0]
              const visible = esVisible(v)
              return (
                <li key={v.id} className={`ad-item${visible ? '' : ' is-hidden'}`}>
                  <span className="ad-thumb">
                    {foto ? <img src={foto} alt="" loading="lazy" /> : <ImagePlus size={20} />}
                  </span>
                  <span className="ad-item-info">
                    <span className="ad-item-top">
                      <span className="ad-chip">{/moto/i.test(v.tipo) ? 'Moto' : 'Auto'}</span>
                      <span className="ad-code">#{v.id}</span>
                      {!visible && <span className="ad-chip ad-chip-off">Oculta</span>}
                    </span>
                    <strong>
                      {v.marca} {v.modelo}
                    </strong>
                    <span className="ad-item-meta">
                      {v.anio || 's/año'} · {precioDeFila(v)}
                    </span>
                  </span>
                  <span className="ad-item-actions">
                    <button
                      type="button"
                      className="ad-btn ad-btn-icon"
                      onClick={() => alternarVisible(v)}
                      aria-label={visible ? 'Ocultar del catálogo' : 'Mostrar en el catálogo'}
                      title={visible ? 'Ocultar del catálogo (ej: vendida)' : 'Mostrar en el catálogo'}
                    >
                      {visible ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                    <button
                      type="button"
                      className="ad-btn ad-btn-icon"
                      onClick={() => setEditando(aFormulario(v))}
                      aria-label={`Editar ${v.marca} ${v.modelo}`}
                      title="Editar"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="ad-btn ad-btn-icon ad-btn-danger"
                      onClick={() => setBorrando(v)}
                      aria-label={`Borrar ${v.marca} ${v.modelo}`}
                      title="Borrar"
                    >
                      <Trash2 size={16} />
                    </button>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </main>

      {editando && (
        <Formulario
          inicial={editando}
          onCancelar={() => setEditando(null)}
          onGuardar={guardar}
          onError={manejarError}
        />
      )}

      {borrando && (
        <Dialogo titulo="¿Borrar esta unidad?" onCerrar={() => setBorrando(null)}>
          <p>
            Se va a borrar <strong>{borrando.marca} {borrando.modelo} {borrando.anio}</strong> de la
            planilla, del catálogo y sus fotos. No se puede deshacer.
          </p>
          <p className="ad-muted">
            Si solo se vendió y querés conservarla, usá el ojito para ocultarla.
          </p>
          <div className="ad-dialog-actions">
            <button type="button" className="ad-btn" onClick={() => setBorrando(null)}>
              Cancelar
            </button>
            <BotonAsync className="ad-btn ad-btn-danger-solid" onClick={confirmarBorrado}>
              <Trash2 size={16} />
              Borrar
            </BotonAsync>
          </div>
        </Dialogo>
      )}

      {importacion && (
        <VistaImportacion
          datos={importacion}
          onCerrar={() => setImportacion(null)}
          onAplicar={aplicarImportacion}
          onError={manejarError}
        />
      )}

      {aviso && (
        <div key={aviso.id} className={`ad-toast ad-toast-${aviso.tipo}`} role="status">
          {aviso.texto}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */

function SinConfigurar() {
  return (
    <div className="ux ad ad-center">
      <div className="ad-card">
        <h1>Falta conectar la planilla</h1>
        <p>
          Configurá la variable <code>VITE_API_URL</code> con la URL de la aplicación web de Google
          Apps Script y volvé a publicar el sitio. Los pasos están en el README del proyecto.
        </p>
        <a className="ad-btn" href="/">
          <ArrowLeft size={16} />
          Volver al catálogo
        </a>
      </div>
    </div>
  )
}

function Login({ onIngresar }) {
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (evento) => {
    evento.preventDefault()
    if (!clave) return
    setEnviando(true)
    setError('')
    try {
      await llamar('login', {}, clave)
      guardarClave(clave)
      onIngresar(clave)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="ux ad ad-center">
      <form className="ad-card ad-login" onSubmit={enviar}>
        <img src="/logo.png" alt="Gordito Motors" className="ad-login-logo" />
        <h1>Administración</h1>
        <p>Ingresá la contraseña para cargar y editar unidades.</p>
        <label className="ad-field">
          <span>Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            autoFocus
          />
        </label>
        {error && (
          <p className="ad-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="ad-btn ad-btn-primary ad-btn-block" disabled={enviando || !clave}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

function Formulario({ inicial, onCancelar, onGuardar, onError }) {
  const [form, setForm] = useState(inicial)
  const [nuevaCaracteristica, setNuevaCaracteristica] = useState('')
  const [urlFoto, setUrlFoto] = useState('')
  const [subiendo, setSubiendo] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const inputFotos = useRef(null)

  const cambiar = (campo) => (evento) => setForm((f) => ({ ...f, [campo]: evento.target.value }))

  const agregarCaracteristica = (texto) => {
    const valor = texto.trim().replace(/;/g, ',')
    if (!valor) return
    setForm((f) =>
      f.caracteristicas.some((c) => normalizarTexto(c) === normalizarTexto(valor))
        ? f
        : { ...f, caracteristicas: [...f.caracteristicas, valor] },
    )
    setNuevaCaracteristica('')
  }

  const quitarCaracteristica = (c) =>
    setForm((f) => ({ ...f, caracteristicas: f.caracteristicas.filter((x) => x !== c) }))

  const subirFotos = async (evento) => {
    const archivos = [...(evento.target.files || [])]
    evento.target.value = ''
    if (!archivos.length) return
    setSubiendo((n) => n + archivos.length)
    for (const archivo of archivos) {
      try {
        const foto = await prepararFoto(archivo)
        const { url } = await llamar('upload', foto)
        setForm((f) => ({ ...f, fotos: [...f.fotos, url] }))
      } catch (fallo) {
        onError(fallo)
      } finally {
        setSubiendo((n) => n - 1)
      }
    }
  }

  const agregarUrl = () => {
    const url = urlFoto.trim()
    if (!/^https:\/\/\S+$/i.test(url)) {
      setError('El link de la foto tiene que empezar con https://')
      return
    }
    setError('')
    setForm((f) => ({ ...f, fotos: [...f.fotos, url] }))
    setUrlFoto('')
  }

  const moverFoto = (i, paso) =>
    setForm((f) => {
      const fotos = [...f.fotos]
      const destino = i + paso
      if (destino < 0 || destino >= fotos.length) return f
      ;[fotos[i], fotos[destino]] = [fotos[destino], fotos[i]]
      return { ...f, fotos }
    })

  const hacerPrincipal = (i) =>
    setForm((f) => {
      const fotos = [...f.fotos]
      const [foto] = fotos.splice(i, 1)
      return { ...f, fotos: [foto, ...fotos] }
    })

  const quitarFoto = (i) => setForm((f) => ({ ...f, fotos: f.fotos.filter((_, j) => j !== i) }))

  const enviar = async (evento) => {
    evento.preventDefault()
    if (!form.marca.trim() || !form.modelo.trim()) {
      setError('Completá la marca y el modelo.')
      return
    }
    if (subiendo) {
      setError('Esperá a que terminen de subir las fotos.')
      return
    }
    const pendiente = nuevaCaracteristica.trim()
    const final = pendiente
      ? { ...form, caracteristicas: [...form.caracteristicas, pendiente] }
      : form
    setGuardando(true)
    setError('')
    try {
      await onGuardar(final)
    } catch (fallo) {
      if (fallo?.esClave) onError(fallo)
      else setError(fallo.message)
      setGuardando(false)
    }
  }

  const sugerencias = SUGERENCIAS.filter(
    (s) => !form.caracteristicas.some((c) => normalizarTexto(c) === normalizarTexto(s)),
  )

  return (
    <Dialogo
      titulo={form.id ? `Editar unidad #${form.id}` : 'Nueva unidad'}
      onCerrar={onCancelar}
      ancho
    >
      <form className="ad-form" onSubmit={enviar} noValidate>
        <fieldset className="ad-grid">
          <div className="ad-field ad-span-2">
            <span>Tipo</span>
            <div className="ad-seg" role="radiogroup" aria-label="Tipo">
              {['auto', 'moto'].map((t) => (
                <label key={t} className={form.tipo === t ? 'is-on' : ''}>
                  <input
                    type="radio"
                    name="tipo"
                    value={t}
                    checked={form.tipo === t}
                    onChange={cambiar('tipo')}
                  />
                  {t === 'auto' ? 'Auto' : 'Moto'}
                </label>
              ))}
            </div>
          </div>

          <label className="ad-field">
            <span>Marca *</span>
            <input value={form.marca} onChange={cambiar('marca')} placeholder="Ej: RENAULT" required />
          </label>
          <label className="ad-field">
            <span>Modelo / versión *</span>
            <input value={form.modelo} onChange={cambiar('modelo')} placeholder="Ej: CLIO MIO 1.2 5 PTAS" required />
          </label>
          <label className="ad-field">
            <span>Año</span>
            <input inputMode="numeric" value={form.anio} onChange={cambiar('anio')} placeholder="2018" />
          </label>
          <label className="ad-field">
            <span>Kilómetros</span>
            <input inputMode="numeric" value={form.km} onChange={cambiar('km')} placeholder="85000 (0 si es 0 km)" />
          </label>
          <label className="ad-field">
            <span>Color</span>
            <input value={form.color} onChange={cambiar('color')} placeholder="GRIS PLATA" />
          </label>
          <label className="ad-field">
            <span>Estado</span>
            <input value={form.estado} onChange={cambiar('estado')} placeholder="Ej: Listo para transferir" />
          </label>
          <label className="ad-field">
            <span>Precio</span>
            <div className="ad-price">
              <select value={form.moneda} onChange={cambiar('moneda')} aria-label="Moneda">
                <option value="ARS">$ ARS</option>
                <option value="USD">U$S USD</option>
              </select>
              <input
                inputMode="numeric"
                value={form.precio}
                onChange={cambiar('precio')}
                placeholder="Vacío = Consultar"
              />
            </div>
          </label>
          <div className="ad-field">
            <span>Visible en la web</span>
            <div className="ad-seg" role="radiogroup" aria-label="Visible en la web">
              {[
                ['SI', 'Sí, publicada'],
                ['NO', 'No, oculta'],
              ].map(([valor, texto]) => (
                <label key={valor} className={form.visible === valor ? 'is-on' : ''}>
                  <input
                    type="radio"
                    name="visible"
                    value={valor}
                    checked={form.visible === valor}
                    onChange={cambiar('visible')}
                  />
                  {texto}
                </label>
              ))}
            </div>
          </div>
        </fieldset>

        <section className="ad-block">
          <h3>Fotos</h3>
          <p className="ad-muted">La primera es la que se ve en el catálogo. Podés subir varias juntas.</p>
          <div className="ad-photos">
            {form.fotos.map((url, i) => (
              <figure key={url + i} className={`ad-photo${i === 0 ? ' is-main' : ''}`}>
                <img src={url} alt={`Foto ${i + 1}`} />
                {i === 0 && <span className="ad-photo-tag">Principal</span>}
                <div className="ad-photo-actions">
                  <button type="button" onClick={() => moverFoto(i, -1)} disabled={i === 0} aria-label="Mover a la izquierda">
                    <ArrowLeft size={14} />
                  </button>
                  {i !== 0 && (
                    <button type="button" onClick={() => hacerPrincipal(i)} aria-label="Usar como principal" title="Usar como principal">
                      <Star size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => moverFoto(i, 1)}
                    disabled={i === form.fotos.length - 1}
                    aria-label="Mover a la derecha"
                  >
                    <ArrowRight size={14} />
                  </button>
                  <button type="button" onClick={() => quitarFoto(i)} aria-label="Quitar foto" title="Quitar">
                    <X size={14} />
                  </button>
                </div>
              </figure>
            ))}
            {Array.from({ length: subiendo }, (_, i) => (
              <div key={`subiendo-${i}`} className="ad-photo ad-photo-loading">
                Subiendo…
              </div>
            ))}
            <button type="button" className="ad-photo ad-photo-add" onClick={() => inputFotos.current?.click()}>
              <ImagePlus size={22} />
              Agregar fotos
            </button>
          </div>
          <input ref={inputFotos} type="file" accept="image/*" multiple hidden onChange={subirFotos} />
          <div className="ad-inline">
            <input
              value={urlFoto}
              onChange={(e) => setUrlFoto(e.target.value)}
              placeholder="…o pegá el link de una foto (https://…)"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  agregarUrl()
                }
              }}
            />
            <button type="button" className="ad-btn" onClick={agregarUrl} disabled={!urlFoto.trim()}>
              Agregar link
            </button>
          </div>
        </section>

        <section className="ad-block">
          <h3>Características</h3>
          <p className="ad-muted">Se muestran como etiquetas en el detalle de la unidad.</p>
          {form.caracteristicas.length > 0 && (
            <ul className="ad-tags">
              {form.caracteristicas.map((c) => (
                <li key={c}>
                  {c}
                  <button type="button" onClick={() => quitarCaracteristica(c)} aria-label={`Quitar ${c}`}>
                    <X size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="ad-inline">
            <input
              value={nuevaCaracteristica}
              onChange={(e) => setNuevaCaracteristica(e.target.value)}
              placeholder="Escribí una característica y apretá Enter"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  agregarCaracteristica(nuevaCaracteristica)
                }
              }}
            />
            <button
              type="button"
              className="ad-btn"
              onClick={() => agregarCaracteristica(nuevaCaracteristica)}
              disabled={!nuevaCaracteristica.trim()}
            >
              <Plus size={16} />
              Agregar
            </button>
          </div>
          {sugerencias.length > 0 && (
            <div className="ad-suggest">
              {sugerencias.map((s) => (
                <button key={s} type="button" onClick={() => agregarCaracteristica(s)}>
                  + {s}
                </button>
              ))}
            </div>
          )}
        </section>

        <label className="ad-field ad-block">
          <span>Descripción</span>
          <textarea
            rows={4}
            value={form.descripcion}
            onChange={cambiar('descripcion')}
            placeholder="Detalles que quieras contar de la unidad"
          />
        </label>

        {error && (
          <p className="ad-error" role="alert">
            {error}
          </p>
        )}

        <div className="ad-dialog-actions ad-sticky">
          <button type="button" className="ad-btn" onClick={onCancelar}>
            Cancelar
          </button>
          <button type="submit" className="ad-btn ad-btn-primary" disabled={guardando || subiendo > 0}>
            {guardando ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Publicar unidad'}
          </button>
        </div>
      </form>
    </Dialogo>
  )
}

/* -------------------------------------------------------------------------- */

const ETIQUETA_ESTADO = { nuevo: 'Nueva', modificado: 'Cambia', igual: 'Sin cambios' }

function VistaImportacion({ datos, onCerrar, onAplicar, onError }) {
  const [error, setError] = useState('')
  const sinFotos = !datos.columnas.includes('foto_url')
  const total = datos.filas.length

  const aplicar = async () => {
    setError('')
    try {
      await onAplicar()
    } catch (fallo) {
      if (fallo?.esClave) onError(fallo)
      else setError(fallo.message)
    }
  }

  return (
    <Dialogo titulo="Importar Excel" onCerrar={onCerrar} ancho>
      <p>
        <strong>{datos.archivo}</strong> (hoja “{datos.hoja}”): {total} unidades.
      </p>
      <div className="ad-stats">
        <span className="ad-stat ad-stat-new">
          <b>{datos.nuevos}</b> nuevas
        </span>
        <span className="ad-stat ad-stat-mod">
          <b>{datos.modificados}</b> con cambios
        </span>
        <span className="ad-stat ad-stat-del">
          <b>{datos.eliminados.length}</b> se borran
        </span>
        <span className="ad-stat">
          <b>{datos.iguales}</b> sin cambios
        </span>
      </div>

      <p className="ad-muted">
        El catálogo va a quedar exactamente como el Excel: lo que no está en el archivo se borra.
        {sinFotos && ' El Excel no tiene columna de fotos, así que se conservan las fotos ya cargadas.'}
        {' '}Columnas leídas: {datos.columnas.map((c) => TITULOS[c] || c).join(', ')}.
      </p>

      <div className="ad-preview">
        <table>
          <thead>
            <tr>
              <th>Estado</th>
              <th>Unidad</th>
              <th>Precio</th>
              <th>Qué cambia</th>
            </tr>
          </thead>
          <tbody>
            {datos.filas
              .filter((f) => f.estado !== 'igual')
              .map((f, i) => (
                <tr key={i}>
                  <td>
                    <span className={`ad-chip ad-chip-${f.estado}`}>{ETIQUETA_ESTADO[f.estado]}</span>
                  </td>
                  <td>
                    {f.vehiculo.marca} {f.vehiculo.modelo} {f.vehiculo.anio}
                  </td>
                  <td>{precioDeFila(f.vehiculo)}</td>
                  <td className="ad-muted">{f.cambios.map((c) => TITULOS[c] || c).join(', ')}</td>
                </tr>
              ))}
            {datos.eliminados.map((v) => (
              <tr key={`del-${v.id}`}>
                <td>
                  <span className="ad-chip ad-chip-borrar">Se borra</span>
                </td>
                <td>
                  {v.marca} {v.modelo} {v.anio}
                </td>
                <td>{precioDeFila(v)}</td>
                <td />
              </tr>
            ))}
          </tbody>
        </table>
        {datos.nuevos + datos.modificados + datos.eliminados.length === 0 && (
          <p className="ad-empty">El Excel coincide con el catálogo actual.</p>
        )}
      </div>

      {error && (
        <p className="ad-error" role="alert">
          {error}
        </p>
      )}

      <div className="ad-dialog-actions">
        <button type="button" className="ad-btn" onClick={onCerrar}>
          Cancelar
        </button>
        <BotonAsync
          className="ad-btn ad-btn-primary"
          onClick={aplicar}
          disabled={datos.nuevos + datos.modificados + datos.eliminados.length === 0}
        >
          Aplicar cambios
        </BotonAsync>
      </div>
    </Dialogo>
  )
}

/* -------------------------------------------------------------------------- */

function BotonAsync({ onClick, children, disabled, ...props }) {
  const [ocupado, setOcupado] = useState(false)
  const montado = useRef(true)
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || ocupado}
      onClick={async () => {
        setOcupado(true)
        try {
          await onClick()
        } finally {
          if (montado.current) setOcupado(false)
        }
      }}
    >
      {ocupado ? 'Procesando…' : children}
    </button>
  )
}

function Dialogo({ titulo, onCerrar, children, ancho = false }) {
  const ref = useRef(null)
  const cerrarRef = useRef(onCerrar)

  useEffect(() => {
    cerrarRef.current = onCerrar
  }, [onCerrar])

  // Solo al abrir: bloquea el scroll, enfoca el diálogo y Escape lo cierra.
  useEffect(() => {
    const previo = document.activeElement
    document.body.classList.add('no-scroll')
    ref.current?.focus()
    const alTeclear = (e) => {
      if (e.key === 'Escape') cerrarRef.current()
    }
    document.addEventListener('keydown', alTeclear)
    return () => {
      document.body.classList.remove('no-scroll')
      document.removeEventListener('keydown', alTeclear)
      if (previo instanceof HTMLElement) previo.focus()
    }
  }, [])

  return (
    <div className="ad-dialog-root" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="ad-dialog-ov" onClick={onCerrar} aria-hidden="true" />
      <div className={`ad-dialog${ancho ? ' is-wide' : ''}`} ref={ref} tabIndex={-1}>
        <div className="ad-dialog-hd">
          <h2>{titulo}</h2>
          <button type="button" className="ad-btn ad-btn-icon" onClick={onCerrar} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="ad-dialog-body">{children}</div>
      </div>
    </div>
  )
}
