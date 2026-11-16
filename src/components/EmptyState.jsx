// Lucian UX/UI Prompt #092 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#092
import './EmptyState.css'

export function EmptyState({ busqueda, hayFiltros, onLimpiar }) {
  const titulo = busqueda
    ? `Sin resultados para “${busqueda}”`
    : hayFiltros
      ? 'No hay unidades con estos filtros'
      : 'Todavía no hay unidades'

  return (
    <div className="empty" role="status">
      <h3 className="empty-title">{titulo}</h3>
      <p className="empty-sub">
        {hayFiltros || busqueda
          ? 'Probá con otra búsqueda o mirá todo el catálogo.'
          : 'Las unidades publicadas en la planilla aparecerán acá.'}
      </p>
      {(hayFiltros || busqueda) && (
        <button type="button" className="empty-reset" onClick={onLimpiar}>
          Ver todo el catálogo
        </button>
      )}
    </div>
  )
}
