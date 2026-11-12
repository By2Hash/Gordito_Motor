// Lucian UX/UI Prompt #273 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#273
// Adaptado: panel lateral de detalle de unidad para Gordito Motors.
// Muestra foto, specs, precio, descripción y botón de WhatsApp de una unidad.
import { useEffect, useRef, useCallback, useMemo } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { enlaceWhatsApp, formatearPrecio, formatearKm, etiquetaTipo } from '../lib/catalogo'
import { VehicleImage } from './VehicleImage'
import './VehicleDetail.css'

export function VehicleDetail({ vehiculo, vehiculos, onCerrar, onCambiarVehiculo }) {
  const rootRef = useRef(null)

  // Índice del vehículo actual dentro de la lista filtrada (para prev/next).
  const indice = useMemo(
    () => vehiculos.findIndex((v) => v.id === vehiculo.id),
    [vehiculo, vehiculos],
  )

  const cerrar = useCallback(() => {
    onCerrar()
  }, [onCerrar])

  const irANext = useCallback(() => {
    if (indice < vehiculos.length - 1 && onCambiarVehiculo) onCambiarVehiculo('next')
  }, [indice, vehiculos.length, onCambiarVehiculo])

  const irAPrev = useCallback(() => {
    if (indice > 0 && onCambiarVehiculo) onCambiarVehiculo('prev')
  }, [indice, onCambiarVehiculo])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const onKey = (e) => {
      if (!root.classList.contains('is-open')) return
      if (e.key === 'Escape') cerrar()
      if (e.key === 'ArrowRight') irANext()
      if (e.key === 'ArrowLeft') irAPrev()
    }
    const onOverlayClick = (e) => {
      if (e.target === root || e.target.classList.contains('vd-ov')) cerrar()
    }
    root.addEventListener('keydown', onKey)
    root.addEventListener('click', onOverlayClick)
    return () => {
      root.removeEventListener('keydown', onKey)
      root.removeEventListener('click', onOverlayClick)
    }
  }, [cerrar, irANext, irAPrev])

  const total = vehiculos.length
  const esPrimero = indice <= 0
  const esUltimo = indice >= total - 1

  return (
    <div className="ux vd-root" ref={rootRef} role="dialog" aria-modal="true" aria-label="Detalle de la unidad">
      <div className="vd-ov" aria-hidden="true" onClick={cerrar} />
      <aside className="vd-panel" aria-hidden={true}>
        <div className="vd-toolbar">
          <button
            type="button"
            className="vd-btn vd-prev"
            aria-label="Unidad anterior"
            disabled={esPrimero}
            onClick={irAPrev}
          >
            <ArrowLeft size={14} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </button>
          <button
            type="button"
            className="vd-btn vd-next"
            aria-label="Siguiente unidad"
            disabled={esUltimo}
            onClick={irANext}
          >
            <ArrowRight size={14} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </button>
          <span className="vd-index">{indice + 1} de {total}</span>
          <button type="button" className="vd-btn vd-close" aria-label="Cerrar detalle" onClick={cerrar}>
            <X size={16} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          </button>
        </div>

        <div className="vd-body">
          <div className="vd-page">
            <VehicleImage
              src={vehiculo.foto}
              alt={`${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.anio}`}
              tipo={vehiculo.tipo}
              prioridad
            />
            <div className="vd-chip-top">
              <span className="vd-chip">
                <span className="vd-chip-dot" aria-hidden="true" />
                Destacado
              </span>
              <span className="vd-chip vd-chip-type">{etiquetaTipo(vehiculo.tipo)}</span>
            </div>
            <div className="vd-info">
              <span className="vd-brand">{vehiculo.marca}</span>
              <h2 className="vd-model">{vehiculo.modelo} {vehiculo.anio}</h2>
              <div className="vd-meta">
                <span>{formatearKm(vehiculo.km)}</span>
                <span>·</span>
                <span>{vehiculo.color}</span>
                <span>·</span>
                <span>{vehiculo.estado}</span>
              </div>
              <div className="vd-price">{formatearPrecio(vehiculo)}</div>
              {vehiculo.descripcion && (
                <div className="vd-desc">
                  <h3 className="vd-desc-title">Descripción</h3>
                  <p className="vd-desc-text">{vehiculo.descripcion}</p>
                </div>
              )}
              <a
                href={enlaceWhatsApp(vehiculo)}
                target="_blank"
                rel="noreferrer"
                className="vd-btn-wa"
              >
                <svg className="vd-wa-ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.19.05-.37-.05-.52-.1-.14-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.11.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.18-1.42-.08-.12-.28-.2-.57-.34M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26C2.16 6.46 6.6 2.02 12.05 2.02c2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.89-9.88 9.89m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.15 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.17-1.24-6.16-3.48-8.4" />
                </svg>
                Consultar por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
