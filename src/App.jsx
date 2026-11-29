import { useCallback, useMemo, useState } from 'react'
import { useCatalogo } from './hooks/useCatalogo'
import { useTema } from './hooks/useTema'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Catalogo } from './components/Catalogo'
import { VehicleDetail } from './components/VehicleDetail'
import { InstagramIcon, WhatsAppIcon } from './components/icons'
import { enlaceWhatsApp, INSTAGRAM, normalizarTexto } from './lib/catalogo'

const ORDENES = [
  { valor: 'recientes', etiqueta: 'Más recientes' },
  { valor: 'precio-asc', etiqueta: 'Precio: menor a mayor' },
  { valor: 'precio-desc', etiqueta: 'Precio: mayor a menor' },
  { valor: 'anio-asc', etiqueta: 'Año: menor a mayor' },
  { valor: 'anio-desc', etiqueta: 'Año: mayor a menor' },
]

const ORDEN_MONEDA = { ARS: 0, USD: 1 }

export function App() {
  const { tema, alternar } = useTema()
  const { vehiculos: todos, cargando, error, actualizando, recargar } = useCatalogo()

  const [tipo, setTipo] = useState('todos')
  const [marca, setMarca] = useState('')
  const [orden, setOrden] = useState('recientes')
  const [busqueda, setBusqueda] = useState('')
  const [vehiculoAbierto, setVehiculoAbierto] = useState(null)
  // Link directo: /?unidad=ID abre el detalle de esa unidad al entrar.
  const [idEnlace, setIdEnlace] = useState(() =>
    new URLSearchParams(window.location.search).get('unidad'),
  )

  const filtrados = useMemo(() => {
    let lista = [...todos]

    if (tipo !== 'todos') lista = lista.filter((v) => v.tipo === tipo)

    if (marca) {
      const m = normalizarTexto(marca)
      lista = lista.filter((v) => normalizarTexto(v.marca) === m)
    }

    if (busqueda) {
      const q = normalizarTexto(busqueda)
      lista = lista.filter(
        (v) =>
          normalizarTexto(v.marca).includes(q) ||
          normalizarTexto(v.modelo).includes(q) ||
          normalizarTexto(v.color).includes(q),
      )
    }

    lista.sort((a, b) => {
      if (orden.startsWith('precio')) {
        const moneda = (ORDEN_MONEDA[a.moneda] ?? 2) - (ORDEN_MONEDA[b.moneda] ?? 2)
        if (moneda !== 0) return moneda
        return orden === 'precio-asc' ? a.precio - b.precio : b.precio - a.precio
      }
      if (orden === 'anio-asc') return a.anio - b.anio
      if (orden === 'anio-desc') return b.anio - a.anio
      return 0
    })

    return lista
  }, [todos, tipo, marca, busqueda, orden])

  const marcasUnicas = useMemo(() => {
    return [...new Set(todos.map((v) => v.marca))].sort().map((m) => ({
      valor: m,
      etiqueta: m,
    }))
  }, [todos])

  const contarPorTipo = (t) => todos.filter((v) => v.tipo === t).length

  const opcionesTipo = [
    { valor: 'todos', etiqueta: 'Todos', cantidad: todos.length },
    { valor: 'auto', etiqueta: 'Autos', cantidad: contarPorTipo('auto') },
    { valor: 'moto', etiqueta: 'Motos', cantidad: contarPorTipo('moto') },
  ]

  const opcionesMarca = [{ valor: '', etiqueta: 'Todas las marcas' }, ...marcasUnicas]
  const opcionesOrden = ORDENES.map((o) => ({ valor: o.valor, etiqueta: o.etiqueta }))

  const hayFiltros = tipo !== 'todos' || Boolean(marca) || Boolean(busqueda)

  const limpiarFiltros = useCallback(() => {
    setTipo('todos')
    setMarca('')
    setBusqueda('')
    setOrden('recientes')
  }, [])

  const unidadAbierta =
    vehiculoAbierto ?? (idEnlace ? todos.find((v) => v.id === idEnlace) ?? null : null)

  const abrirUnidad = useCallback((vehiculo) => setVehiculoAbierto(vehiculo), [])
  const cerrarUnidad = useCallback(() => {
    setVehiculoAbierto(null)
    setIdEnlace(null)
    if (window.location.search) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    }
  }, [])

  const cambiarVehiculo = useCallback(
    (direccion) => {
      if (!unidadAbierta) return
      const indice = filtrados.findIndex((v) => v.id === unidadAbierta.id)
      const siguiente = direccion === 'next' ? indice + 1 : indice - 1
      setVehiculoAbierto(filtrados[siguiente] ?? unidadAbierta)
    },
    [filtrados, unidadAbierta],
  )

  const irATipo = useCallback((nuevoTipo) => {
    setTipo(nuevoTipo)
    setMarca('')
    setBusqueda('')
    setOrden('recientes')
  }, [])

  return (
    <>
      <a className="skip-link" href="#catalogo">
        Saltar al catálogo
      </a>

      <Header tema={tema} alternarTema={alternar} onTipo={irATipo} />

      <Hero
        onVerCatalogo={() => {
          irATipo('todos')
          document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
        }}
      />

      <Catalogo
        vehiculos={filtrados}
        total={todos.length}
        cargando={cargando}
        error={error}
        actualizando={actualizando}
        recargar={recargar}
        tipo={tipo}
        onTipo={setTipo}
        busqueda={busqueda}
        onBuscar={setBusqueda}
        marca={marca}
        onMarca={setMarca}
        orden={orden}
        onOrden={setOrden}
        opcionesTipo={opcionesTipo}
        opcionesMarca={opcionesMarca}
        opcionesOrden={opcionesOrden}
        hayFiltros={hayFiltros}
        onLimpiar={limpiarFiltros}
        onAbrirUnidad={abrirUnidad}
      />

      <Contacto />

      {unidadAbierta && (
        <VehicleDetail
          vehiculo={unidadAbierta}
          vehiculos={filtrados}
          onCerrar={cerrarUnidad}
          onCambiarVehiculo={cambiarVehiculo}
        />
      )}
    </>
  )
}

function Contacto() {
  return (
    <section id="contacto" className="contacto">
      <div className="container contacto-in">
        <div className="contacto-copy">
          <h2>¿Buscás una unidad?</h2>
          <p>Escribinos y te respondemos directo por WhatsApp.</p>
        </div>

        <div className="contacto-actions">
          <a
            className="btn btn-wa"
            href={enlaceWhatsApp()}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsAppIcon />
            WhatsApp
          </a>
          <a
            className="btn btn-ghost"
            href={INSTAGRAM}
            target="_blank"
            rel="noreferrer"
          >
            <InstagramIcon />
            Instagram
          </a>
        </div>
      </div>

      <div className="container contacto-foot">
        <span>© {new Date().getFullYear()} Gordito Motors</span>
        <a href="#inicio">Volver arriba</a>
      </div>
    </section>
  )
}

export default App
