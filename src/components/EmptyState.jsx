// Lucian UX/UI Prompt #092 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#092
import { ArrowRight, RotateCcw } from 'lucide-react'
import './EmptyState.css'

/**
 * Estado vacío de #092: la lupa recorre las estanterías y ofrece quitar
 * el filtro que más resultados devuelve.
 */
export function EmptyState({
  busqueda,
  filtros,
  sugerencias,
  onQuitar,
  onLimpiar,
  onSugerir,
}) {
  const titulo = busqueda
    ? `Sin resultados para “${busqueda}”`
    : 'No hay unidades con estos filtros'
  const conSugerencias = filtros.length > 0

  return (
    <div className="empty" role="status">
      <div className="empty-art" aria-hidden="true">
        <svg viewBox="0 0 150 92">
          <path className="empty-shelf" d="M8 30h134M8 56h134M8 82h134" />
          <g className="empty-lens">
            <circle cx="34" cy="38" r="20" />
            <path className="empty-gl" d="M24 30a12 12 0 0 1 8-5" />
            <path d="M48 52l14 14" />
          </g>
        </svg>
      </div>

      <h3 className="empty-title">{titulo}</h3>
      <p className="empty-sub">
        {conSugerencias
          ? 'Quitá un filtro para volver a ver unidades.'
          : 'Probá con otra marca o modelo, o mirá todo el catálogo.'}
      </p>

      <div className={`empty-sgs${conSugerencias ? '' : ' is-pop'}`}>
        {conSugerencias
          ? filtros.map((filtro, indice) => (
              <button
                key={filtro.clave}
                type="button"
                className="empty-sg"
                style={{ '--i': indice }}
                onClick={() => onQuitar(filtro.clave)}
                aria-label={`Quitar ${filtro.etiqueta} y ver ${filtro.resultados} ${
                  filtro.resultados === 1 ? 'unidad' : 'unidades'
                }`}
              >
                <s>{filtro.etiqueta}</s>
                <span>
                  <b>
                    {filtro.resultados} {filtro.resultados === 1 ? 'unidad' : 'unidades'}
                  </b>{' '}
                  al quitar este filtro
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
            ))
          : sugerencias.map((sugerencia, indice) => (
              <button
                key={sugerencia}
                type="button"
                className="empty-sg"
                style={{ '--i': indice }}
                onClick={() => onSugerir(sugerencia)}
              >
                {sugerencia}
                <ArrowRight aria-hidden="true" />
              </button>
            ))}
      </div>

      <button type="button" className="empty-reset" onClick={onLimpiar}>
        <RotateCcw aria-hidden="true" />
        Ver todo el catálogo
      </button>
    </div>
  )
}
