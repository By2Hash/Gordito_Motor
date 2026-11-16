import { formatearKm, formatearPrecio } from '../lib/catalogo'
import { VehicleImage } from './VehicleImage'
import './VehicleCard.css'

export function VehicleCard({ vehiculo, onAbrir }) {
  const { marca, modelo, anio, km, tipo } = vehiculo
  const nombre = `${marca} ${modelo} ${anio}`.trim()

  return (
    <button
      type="button"
      className="vcard"
      onClick={() => onAbrir(vehiculo)}
      aria-label={`Ver detalle de ${nombre}`}
    >
      <span className="vcard-media">
        <VehicleImage src={vehiculo.foto} alt={nombre} tipo={tipo} />
      </span>

      <span className="vcard-body">
        <span className="vcard-brand">{marca}</span>
        <span className="vcard-model">{modelo}</span>
        <span className="vcard-meta">
          {anio || '—'} · {formatearKm(km, anio)}
        </span>
        <span className="vcard-price">{formatearPrecio(vehiculo)}</span>
      </span>
    </button>
  )
}
