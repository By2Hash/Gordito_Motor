import { ArrowRight, ArrowUpRight, CalendarDays, Gauge, Palette } from 'lucide-react'
import { etiquetaTipo, formatearKm, formatearPrecio } from '../lib/catalogo'
import { VehicleImage } from './VehicleImage'
import './VehicleCard.css'

export function VehicleCard({ vehiculo, onAbrir }) {
  const { marca, modelo, anio, km, color, tipo, estado } = vehiculo
  const nombre = `${marca} ${modelo} ${anio}`.trim()

  return (
    <button
      type="button"
      className="vcard"
      onClick={(evento) => onAbrir(vehiculo, evento.currentTarget)}
      aria-label={`Ver detalle de ${nombre}`}
    >
      <span className="vcard-media">
        <VehicleImage src={vehiculo.foto} alt={nombre} tipo={tipo} />
        <span className="vcard-tags">
          <span className="vcard-tag">{etiquetaTipo(tipo)}</span>
          {km === 0 && <span className="vcard-tag vcard-tag-accent">0 km</span>}
        </span>
        <span className="vcard-hint" aria-hidden="true">
          Ver detalle
          <ArrowUpRight />
        </span>
      </span>

      <span className="vcard-body">
        <span className="vcard-top">
          <span className="vcard-brand">{marca}</span>
          {estado && <span className="vcard-estado">{estado}</span>}
        </span>
        <span className="vcard-model">{modelo}</span>

        <span className="vcard-specs">
          <span>
            <CalendarDays aria-hidden="true" />
            {anio || '—'}
          </span>
          <span>
            <Gauge aria-hidden="true" />
            {formatearKm(km)}
          </span>
          <span>
            <Palette aria-hidden="true" />
            {color}
          </span>
        </span>

        <span className="vcard-foot">
          <span className="vcard-price">{formatearPrecio(vehiculo)}</span>
          <span className="vcard-arrow" aria-hidden="true">
            <ArrowRight />
          </span>
        </span>
      </span>
    </button>
  )
}
