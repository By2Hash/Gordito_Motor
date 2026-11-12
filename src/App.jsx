import { useMemo, useState } from 'react'
import { useCatalogo } from './hooks/useCatalogo'
import { useTema } from './hooks/useTema'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Catalogo } from './components/Catalogo'
import { VehicleDetail } from './components/VehicleDetail'
import { etiquetaTipo, normalizarTexto } from './lib/catalogo'

const ORDENES = [
  { valor: 'recientes', etiqueta: 'Más recientes' },
  { valor: 'precio-asc', etiqueta: 'Precio: menor a mayor' },
  { valor: 'precio-desc', etiqueta: 'Precio: mayor a menor' },
  { valor: 'anio-asc', etiqueta: 'Año: menor a mayor' },
  { valor: 'anio-desc', etiqueta: 'Año: mayor a menor' },
]

export function App() {
  const { tema, alternar } = useTema()
  const {
    vehiculos: todos,
    cargando,
    error,
    origen,
    actualizando,
    actualizado,
    recargar,
  } = useCatalogo()

  // Estado de filtros y detalle.
  const [tipo, setTipo] = useState('todos')
  const [marca, setMarca] = useState('')
  const [orden, setOrden] = useState('recientes')
  const [busqueda, setBusqueda] = useState('')
  const [vehiculoAbierto, setVehiculoAbierto] = useState(null)

  // Vehículos filtrados según tipo, marca y búsqueda.
  const filtrados = useMemo(() => {
    let lista = [...todos]

    if (tipo !== 'todos') {
      lista = lista.filter((v) => v.tipo === tipo)
    }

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
          normalizarTexto(v.color).includes(q) ||
          normalizarTexto(v.estado).includes(q),
      )
    }

    // Ordenamiento.
    lista.sort((a, b) => {
      if (orden === 'precio-asc') return a.precio - b.precio
      if (orden === 'precio-desc') return b.precio - a.precio
      if (orden === 'anio-asc') return a.anio - b.anio
      if (orden === 'anio-desc') return b.anio - a.anio
      // 'recientes' por defecto: mantener el orden del CSV (más reciente primero según la hoja).
      return 0
    })

    return lista
  }, [todos, tipo, marca, busqueda, orden])

  // Opciones de filtro dinámicas a partir de la lista completa.
  const marcasUnicas = useMemo(() => {
    const marcas = [...new Set(todos.map((v) => v.marca))].sort()
    return marcas.map((m) => {
      const cantidad = todos.filter((v) => v.marca === m).length
      return { valor: m, etiqueta: m, cantidad }
    })
  }, [todos])

  const contarPorTipo = (t) => todos.filter((v) => v.tipo === t).length

  const opcionesTipo = [
    { valor: 'todos', etiqueta: 'Todos', cantidad: todos.length },
    { valor: 'auto', etiqueta: 'Autos', cantidad: contarPorTipo('auto') },
    { valor: 'moto', etiqueta: 'Motos', cantidad: contarPorTipo('moto') },
  ]

  const opcionesMarca = [{ valor: '', etiqueta: 'Todas las marcas' }, ...marcasUnicas]

  const opcionesOrden = ORDENES.map((o) => ({
    valor: o.valor,
    etiqueta: o.etiqueta,
  }))

  // Vehículo destacado para el Hero: el primero de la lista filtrada (o el primero del catálogo).
  const destacado = useMemo(() => filtrados[0] ?? null, [filtrados])

  const totalUnidades = filtrados.length
  const totalMarcas = marcasUnicas.length
  const totalCeroKm = todos.filter((v) => v.km === 0).length

  const filtrosActivos = useMemo(() => {
    const activa = []
    if (tipo !== 'todos') {
      activa.push({ clave: 'tipo', etiqueta: etiquetaTipo(tipo), resultados: filtrados.length })
    }
    if (marca) {
      activa.push({ clave: 'marca', etiqueta: marca, resultados: filtrados.length })
    }
    if (busqueda) {
      activa.push({ clave: 'buscar', etiqueta: `“${busqueda}”`, resultados: filtrados.length })
    }
    return activa
  }, [tipo, marca, busqueda, filtrados])

  const hayFiltros = filtrosActivos.length > 0

  const abrirUnidad = (vehiculo) => {
    setVehiculoAbierto(vehiculo)
  }

  const cerrarUnidad = () => {
    setVehiculoAbierto(null)
  }

  const irATipo = (t) => {
    setTipo(t)
    setMarca('')
    setBusqueda('')
    setOrden('recientes')
  }

  return (
    <>
      <Header
        tema={tema}
        alternarTema={alternar}
        onTipo={irATipo}
        enDetalle={vehiculoAbierto !== null}
      />

      {vehiculoAbierto ? (
        <VehicleDetail
          vehiculo={vehiculoAbierto}
          vehiculos={filtrados}
          onCerrar={cerrarUnidad}
          onCambiarVehiculo={(direccion) => {
            const idx = filtrados.findIndex((v) => v.id === vehiculoAbierto?.id)
            const siguiente = direccion === 'next' ? idx + 1 : idx - 1
            if (siguiente >= 0 && siguiente < filtrados.length) {
              setVehiculoAbierto(filtrados[siguiente])
            }
          }}
        />
      ) : (
        <>
          <Hero
            destacado={destacado}
            totalUnidades={totalUnidades}
            totalMarcas={totalMarcas}
            totalCeroKm={totalCeroKm}
            onVerUnidad={abrirUnidad}
            onVerCatalogo={() => {
              const seccion = document.getElementById('catalogo')
              if (seccion) {
                seccion.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            }}
          />

          <Catalogo
            vehiculos={filtrados}
            total={todos.length}
            cargando={cargando}
            error={error}
            origen={origen}
            actualizando={actualizando}
            actualizado={actualizado}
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
            filtrosActivos={filtrosActivos}
            sugerencias={marcasUnicas.slice(0, 6).map((m) => m.valor)}
            onQuitarFiltro={(clave) => {
              if (clave === 'tipo') setTipo('todos')
              else if (clave === 'marca') setMarca('')
              else if (clave === 'buscar') setBusqueda('')
            }}
            onLimpiar={() => {
              setTipo('todos')
              setMarca('')
              setBusqueda('')
              setOrden('recientes')
            }}
            hayFiltros={hayFiltros}
            onAbrirUnidad={abrirUnidad}
          />

          <ComoComprar />
          <Contacto />
        </>
      )}
    </>
  )
}

function ComoComprar() {
  return (
    <section id="como-comprar" className="section section-tight">
      <div className="container">
        <div className="sec-head">
          <div>
            <p className="eyebrow">Cómo comprar</p>
            <h2>Comprá tu vehículo en 3 pasos</h2>
          </div>
          <p>
            Sin trámites complicados, sin intermediarios. Elegí tu unidad, escribínos
            por WhatsApp y cerrá la operación directamente con nosotros.
          </p>
        </div>

        <div className="pasos">
          <div className="paso">
            <div className="paso-numero">1</div>
            <h3>Elegí tu unidad</h3>
            <p>Navegá por el catálogo de autos y motos, filtrá por tipo, marca o precio y encontrá el vehículo que buscas.</p>
          </div>
          <div className="paso">
            <div className="paso-numero">2</div>
            <h3>Escribinos por WhatsApp</h3>
            <p>Usá el botón de consulta en cada unidad o en el menú. Te respondemos directo, sin formularios ni esperas.</p>
          </div>
          <div className="paso">
            <div className="paso-numero">3</div>
            <h3>Cerrá la operación</h3>
            <p>Coordiná la visita, la prueba de manejo y los papeles. Atención directa y sin intermediarios.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Contacto() {
  const ENVIAR_A = 'baupereiro9301@gmail.com'

  const enviarConsulta = (evento) => {
    evento.preventDefault()

    const formData = new FormData(evento.currentTarget)
    const nombre = formData.get('nombre') || ''
    const email = formData.get('email') || ''
    const telefono = formData.get('telefono') || ''
    const mensaje = formData.get('mensaje') || ''

    const cuerpo = [
      `Hola Gordito Motors!`,
      ``,
      `Nombre: ${nombre}`,
      `Email: ${email}`,
      `Teléfono: ${telefono}`,
      ``,
      `Mensaje:`,
      `${mensaje}`,
    ].join('%0A')

    const asunto = encodeURIComponent('Consulta desde el catálogo web')
    const url = `mailto:${ENVIAR_A}?subject=${asunto}&body=${cuerpo}`

    window.location.href = url
  }

  return (
    <section id="contacto" className="section section-tight">
      <div className="container">
        <div className="sec-head">
          <div>
            <p className="eyebrow">Contacto</p>
            <h2>Escribinos</h2>
          </div>
          <p>
            Tenés alguna consulta sobre una unidad, financiación o necesitás más
            información? Completá el formulario y te respondemos a la brevedad.
          </p>
        </div>

        <form className="formulario-contacto" onSubmit={enviarConsulta}>
          <div className="form-grid">
            <div className="fld">
              <label className="fld-lab" htmlFor="nombre">
                Nombre y apellido
              </label>
              <input
                id="nombre"
                name="nombre"
                type="text"
                required
                placeholder="Juan Pérez"
              />
            </div>
            <div className="fld">
              <label className="fld-lab" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="juan@email.com"
              />
            </div>
            <div className="fld">
              <label className="fld-lab" htmlFor="telefono">
                Teléfono
              </label>
              <input
                id="telefono"
                name="telefono"
                type="tel"
                required
                placeholder="351 1234567"
              />
            </div>
            <div className="fld fld-full">
              <label className="fld-lab" htmlFor="mensaje">
                Mensaje
              </label>
              <textarea
                id="mensaje"
                name="mensaje"
                rows="5"
                required
                placeholder="Contanos qué vehículo te interesa o tu consulta..."
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-wa" style={{ width: '100%' }}>
            Enviar consulta
          </button>
        </form>
      </div>
    </section>
  )
}

export default App
