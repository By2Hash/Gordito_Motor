// Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
import { useLayoutEffect, useRef } from 'react'
import './TabsPill.css'

/**
 * El riel de filtros de #039, adaptado a un grupo de filtros (aria-pressed)
 * en lugar de pestañas con panel.
 */
export function TabsPill({ opciones, valor, onCambiar }) {
  const listaRef = useRef(null)
  const pillRef = useRef(null)
  const botonesRef = useRef([])
  const indice = Math.max(
    0,
    opciones.findIndex((opcion) => opcion.valor === valor),
  )

  useLayoutEffect(() => {
    const lista = listaRef.current
    const pill = pillRef.current
    if (!lista || !pill) return undefined

    const mover = () => {
      const boton = botonesRef.current[indice]
      if (!boton) return
      pill.style.setProperty('--x', `${boton.offsetLeft}px`)
      pill.style.setProperty('--w', `${boton.offsetWidth}px`)
    }

    mover()
    document.fonts?.ready.then(mover).catch(() => {})

    if (!('ResizeObserver' in window)) {
      window.addEventListener('resize', mover)
      return () => window.removeEventListener('resize', mover)
    }

    const observador = new ResizeObserver(mover)
    observador.observe(lista)
    botonesRef.current.forEach((boton) => boton && observador.observe(boton))

    return () => observador.disconnect()
  }, [indice, opciones])

  return (
    <div className="tabs" ref={listaRef} role="group" aria-label="Filtrar por tipo">
      <span className="tabs-pill" ref={pillRef} aria-hidden="true" />
      {opciones.map((opcion, posicion) => (
        <button
          key={opcion.valor}
          ref={(nodo) => {
            botonesRef.current[posicion] = nodo
          }}
          type="button"
          className="tabs-tab"
          aria-pressed={opcion.valor === valor}
          onClick={() => onCambiar(opcion.valor)}
        >
          {opcion.etiqueta}
          {typeof opcion.cantidad === 'number' && (
            <span className="tabs-count">{opcion.cantidad}</span>
          )}
        </button>
      ))}
    </div>
  )
}
