// Lucian UX/UI Prompt #273 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#273
// Adaptado: panel de detalle de unidad para Gordito Motors.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { enlaceWhatsApp, formatearPrecio, formatearKm } from '../lib/catalogo'
import { WhatsAppIcon } from './icons'
import { VehicleImage } from './VehicleImage'
import './VehicleDetail.css'

export function VehicleDetail({ vehiculo, vehiculos, onCerrar, onCambiarVehiculo }) {
  const rootRef = useRef(null)
  const cerrarRef = useRef(null)
  const [abierto, setAbierto] = useState(false)

  const indice = useMemo(
    () => vehiculos.findIndex((v) => v.id === vehiculo.id),
    [vehiculo, vehiculos],
  )
  const total = vehiculos.length
  const esPrimero = indice <= 0
  const esUltimo = indice >= total - 1

  const irANext = useCallback(() => {
    if (!esUltimo) onCambiarVehiculo('next')
  }, [esUltimo, onCambiarVehiculo])

  const irAPrev = useCallback(() => {
    if (!esPrimero) onCambiarVehiculo('prev')
  }, [esPrimero, onCambiarVehiculo])

  // Bloqueo de scroll, foco inicial y animación de entrada.
  useEffect(() => {
    const previo = document.activeElement
    document.body.classList.add('no-scroll')
    const raf = window.requestAnimationFrame(() => {
      setAbierto(true)
      cerrarRef.current?.focus({ preventScroll: true })
    })

    return () => {
      window.cancelAnimationFrame(raf)
      document.body.classList.remove('no-scroll')
      if (previo instanceof HTMLElement) previo.focus({ preventScroll: true })
    }
  }, [])

  // Teclado: Escape cierra, flechas navegan y Tab queda atrapado en el panel.
  useEffect(() => {
    const alTeclear = (evento) => {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        onCerrar()
        return
      }
      if (evento.key === 'ArrowRight') {
        evento.preventDefault()
        irANext()
        return
      }
      if (evento.key === 'ArrowLeft') {
        evento.preventDefault()
        irAPrev()
        return
      }
      if (evento.key !== 'Tab' || !rootRef.current) return

      const enfocables = [
        ...rootRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ]
      if (!enfocables.length) return

      const primero = enfocables[0]
      const ultimo = enfocables[enfocables.length - 1]
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero.focus()
      }
    }

    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [onCerrar, irANext, irAPrev])

  return (
    <div
      className={`ux vd-root${abierto ? ' is-open' : ''}`}
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de ${vehiculo.marca} ${vehiculo.modelo}`}
    >
      <div className="vd-ov" aria-hidden="true" onClick={onCerrar} />

      <aside className="vd-panel">
        <div className="vd-toolbar">
          <button
            type="button"
            className="vd-btn"
            aria-label="Unidad anterior"
            disabled={esPrimero}
            onClick={irAPrev}
          >
            <ArrowLeft size={14} />
          </button>
          <button
            type="button"
            className="vd-btn"
            aria-label="Siguiente unidad"
            disabled={esUltimo}
            onClick={irANext}
          >
            <ArrowRight size={14} />
          </button>
          <span className="vd-index">
            {indice + 1} / {total}
          </span>
          <button
            type="button"
            className="vd-btn vd-close"
            ref={cerrarRef}
            aria-label="Cerrar detalle"
            onClick={onCerrar}
          >
            <X size={16} />
          </button>
        </div>

        <div className="vd-body">
          <div className="vd-photo">
            <VehicleImage
              src={vehiculo.foto}
              alt={`${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.anio}`}
              tipo={vehiculo.tipo}
              prioridad
            />
          </div>

          <div className="vd-info">
            <span className="vd-brand">{vehiculo.marca}</span>
            <h2 className="vd-model">
              {vehiculo.modelo} {vehiculo.anio}
            </h2>
            <div className="vd-meta">
              <span>{formatearKm(vehiculo.km, vehiculo.anio)}</span>
              <span aria-hidden="true">·</span>
              <span>{vehiculo.color}</span>
            </div>
            <div className="vd-price">{formatearPrecio(vehiculo)}</div>

            {vehiculo.descripcion && <p className="vd-desc">{vehiculo.descripcion}</p>}

            <a
              href={enlaceWhatsApp(vehiculo)}
              target="_blank"
              rel="noreferrer"
              className="vd-btn-wa"
            >
              <WhatsAppIcon />
              Consultar por WhatsApp
            </a>
          </div>
        </div>
      </aside>
    </div>
  )
}
