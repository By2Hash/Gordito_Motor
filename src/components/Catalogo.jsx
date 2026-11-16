import { RefreshCw, Search, X } from 'lucide-react'
import { EmptyState } from './EmptyState'
import { SelectListbox } from './SelectListbox'
import { TabsPill } from './TabsPill'
import { VehicleCard } from './VehicleCard'
import './Catalogo.css'

const ESQUELETOS = [0, 1, 2, 3, 4, 5]

function SkeletonCard() {
  return (
    <div className="vcard vcard-skeleton" aria-hidden="true">
      <div className="vcard-media skeleton" />
      <div className="vcard-body">
        <div className="sk-line skeleton" style={{ width: '34%' }} />
        <div className="sk-line skeleton" style={{ width: '82%', height: 16 }} />
        <div className="sk-line skeleton" style={{ width: '46%', height: 18, marginTop: 12 }} />
      </div>
    </div>
  )
}

export function Catalogo({
  vehiculos,
  total,
  cargando,
  error,
  actualizando,
  recargar,
  tipo,
  onTipo,
  busqueda,
  onBuscar,
  marca,
  onMarca,
  orden,
  onOrden,
  opcionesTipo,
  opcionesMarca,
  opcionesOrden,
  hayFiltros,
  onLimpiar,
  onAbrirUnidad,
}) {
  const mostrando = vehiculos.length

  return (
    <section className="catalogo" id="catalogo" aria-labelledby="catalogo-titulo">
      <div className="container">
        <div className="sec-head">
          <h2 id="catalogo-titulo">Unidades</h2>
          <div className="catalogo-meta">
            <span role="status" aria-live="polite">
              {mostrando === total ? `${total} unidades` : `${mostrando} de ${total}`}
            </span>
            {hayFiltros && (
              <button type="button" className="catalogo-link" onClick={onLimpiar}>
                Limpiar
              </button>
            )}
            <button
              type="button"
              className="catalogo-icon"
              onClick={recargar}
              aria-label="Actualizar catálogo"
              title="Actualizar catálogo"
            >
              <RefreshCw className={actualizando ? 'is-spinning' : ''} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="filtros">
          <TabsPill opciones={opcionesTipo} valor={tipo} onCambiar={onTipo} />

          <label className="fld" htmlFor="buscar-unidad">
            <span className="sr-only">Buscar por marca o modelo</span>
            <Search className="fld-ic" aria-hidden="true" />
            <input
              id="buscar-unidad"
              type="search"
              value={busqueda}
              onChange={(evento) => onBuscar(evento.target.value)}
              placeholder="Buscar marca o modelo"
              autoComplete="off"
            />
            {busqueda && (
              <button
                type="button"
                className="fld-x"
                onClick={() => onBuscar('')}
                aria-label="Borrar búsqueda"
              >
                <X aria-hidden="true" />
              </button>
            )}
          </label>

          <SelectListbox
            etiqueta="Marca"
            valor={marca}
            opciones={opcionesMarca}
            onCambiar={onMarca}
          />

          <SelectListbox
            etiqueta="Orden"
            valor={orden}
            opciones={opcionesOrden}
            onCambiar={onOrden}
          />
        </div>

        {error && (
          <div className="aviso" role="alert">
            <p>{error}</p>
            <button type="button" className="aviso-btn" onClick={recargar}>
              Reintentar
            </button>
          </div>
        )}

        {cargando ? (
          <div className="vehiculos-grid" aria-hidden="true">
            {ESQUELETOS.map((clave) => (
              <SkeletonCard key={clave} />
            ))}
          </div>
        ) : mostrando > 0 ? (
          <div className="vehiculos-grid">
            {vehiculos.map((vehiculo) => (
              <VehicleCard key={vehiculo.id} vehiculo={vehiculo} onAbrir={onAbrirUnidad} />
            ))}
          </div>
        ) : (
          <EmptyState busqueda={busqueda} hayFiltros={hayFiltros} onLimpiar={onLimpiar} />
        )}
      </div>
    </section>
  )
}
