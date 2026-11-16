// Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
import './TabsPill.css'

/** Grupo de filtros segmentado, sin animación deslizante. */
export function TabsPill({ opciones, valor, onCambiar }) {
  return (
    <div className="tabs" role="group" aria-label="Filtrar por tipo">
      {opciones.map((opcion) => (
        <button
          key={opcion.valor}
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
