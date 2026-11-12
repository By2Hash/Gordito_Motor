import { RefreshCw, Search, Tag, X } from 'lucide-react'
import { fechaCorta } from '../lib/catalogo'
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
        <div className="sk-line skeleton" style={{ width: '82%', height: 18 }} />
        <div className="sk-line skeleton" style={{ width: '60%' }} />
        <div className="sk-line skeleton" style={{ width: '46%', height: 20, marginTop: 14 }} />
      </div>
    </div>
  )
}

export function Catalogo({
  vehiculos,
  total,
  cargando,
  error,
  origen,
  actualizando,
  actualizado,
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
  filtrosActivos,
  sugerencias,
  onQuitarFiltro,
  onLimpiar,
  hayFiltros,
  onAbrirUnidad,
}) {
  const mostrando = vehiculos.length

  return (
    <section className="catalogo" id="catalogo" aria-labelledby="catalogo-titulo">
      <div className="container">
        <div className="sec-head">
          <div>
            <p className="eyebrow">Catálogo</p>
            <h2 id="catalogo-titulo">Encontrá tu próxima unidad</h2>
          </div>
          <p>
            Filtrá por tipo o marca, buscá por modelo y abrí cada unidad para ver todos
            los detalles. La consulta se hace por WhatsApp, sin crear cuenta.
          </p>
        </div>

        <div className="filtros">
          <div className="filtros-top">
            <TabsPill opciones={opcionesTipo} valor={tipo} onCambiar={onTipo} />
            <div className="filtros-resumen">
              <span role="status" aria-live="polite">
                <b>{mostrando}</b> {mostrando === 1 ? 'unidad' : 'unidades'}
              </span>
              {hayFiltros && (
                <button type="button" className="filtros-limpiar" onClick={onLimpiar}>
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>

          <div className="filtros-row">
            <label className="fld" htmlFor="buscar-unidad">
              <span className="fld-lab">Buscar</span>
              <span className="fld-box">
                <Search className="fld-ic" aria-hidden="true" />
                <input
                  id="buscar-unidad"
                  type="search"
                  value={busqueda}
                  onChange={(evento) => onBuscar(evento.target.value)}
                  placeholder="Modelo, marca o color"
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
              </span>
            </label>

            <SelectListbox
              etiqueta="Marca"
              valor={marca}
              opciones={opcionesMarca}
              onCambiar={onMarca}
              icono={<Tag />}
            />

            <SelectListbox
              etiqueta="Orden"
              valor={orden}
              opciones={opcionesOrden}
              onCambiar={onOrden}
              icono={<RefreshCw />}
            />
          </div>
        </div>

        {error && (
          <div className="aviso" role="alert">
            <span className="aviso-ic" aria-hidden="true">
              <RefreshCw />
            </span>
            <p>
              {origen === 'demo'
                ? 'No pudimos conectar con la planilla. Estás viendo unidades de ejemplo hasta que se publique el catálogo.'
                : 'Sin conexión con la planilla. Mostramos la última copia guardada en este dispositivo.'}
            </p>
            <button type="button" className="aviso-btn" onClick={recargar}>
              Reintentar
            </button>
          </div>
        )}

        <div className="catalogo-pie">
          <p>
            {cargando ? (
              'Cargando catálogo…'
            ) : (
              <>
                Mostrando <b>{mostrando}</b> de <b>{total}</b> unidades
              </>
            )}
          </p>
          <div className="catalogo-estado">
            {actualizado && <span>Actualizado {fechaCorta(actualizado)}</span>}
            <button
              type="button"
              className="catalogo-refresh"
              onClick={recargar}
              aria-label="Actualizar catálogo"
              title="Actualizar catálogo"
            >
              <RefreshCw className={actualizando ? 'is-spinning' : ''} aria-hidden="true" />
            </button>
          </div>
        </div>

        {cargando ? (
          <div className="vehiculos-grid" aria-hidden="true">
            {ESQUELETOS.map((clave) => (
              <SkeletonCard key={clave} />
            ))}
          </div>
        ) : mostrando > 0 ? (
          <div className="vehiculos-grid">
            {vehiculos.map((vehiculo) => (
              <VehicleCard
                key={vehiculo.id}
                vehiculo={vehiculo}
                onAbrir={onAbrirUnidad}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            busqueda={busqueda}
            filtros={filtrosActivos}
            sugerencias={sugerencias}
            onQuitar={onQuitarFiltro}
            onLimpiar={onLimpiar}
            onSugerir={(texto) => onBuscar(texto)}
          />
        )}
      </div>
    </section>
  )
}
