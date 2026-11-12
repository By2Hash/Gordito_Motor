// Lucian UX/UI Prompt #216 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#216
import { useEffect, useRef } from 'react'
import { ArrowDown, ArrowUpRight, MessageCircle, ShieldCheck } from 'lucide-react'
import { enlaceWhatsApp, etiquetaTipo, formatearKm, formatearPrecio } from '../lib/catalogo'
import { WhatsAppIcon, WheelMark } from './icons'
import { VehicleImage } from './VehicleImage'
import './Hero.css'

const LINEAS = [
  ['Tu', 'próximo', 'vehículo,'],
  ['sin', 'vueltas.'],
]

function TituloAnimado() {
  let retraso = 320
  return (
    <h1
      className="hero-h"
      id="hero-titulo"
      aria-label="Tu próximo vehículo, sin vueltas."
    >
      {LINEAS.map((linea, indiceLinea) => (
        <span className="hero-line" key={indiceLinea}>
          {linea.map((palabra, indice) => {
            const espera = retraso
            retraso += 70
            return (
              <span key={palabra}>
                <span className="hero-w">
                  <span style={{ '--d': `${espera}ms` }}>{palabra}</span>
                </span>
                {indice < linea.length - 1 ? ' ' : ''}
              </span>
            )
          })}
        </span>
      ))}
    </h1>
  )
}

export function Hero({
  destacado,
  totalUnidades,
  totalMarcas,
  totalCeroKm,
  onVerUnidad,
  onVerCatalogo,
}) {
  const raizRef = useRef(null)
  const botonRef = useRef(null)

  useEffect(() => {
    const raiz = raizRef.current
    if (!raiz) return undefined

    const mostrar = () => raiz.classList.add('is-in')

    if (!('IntersectionObserver' in window)) {
      mostrar()
      return undefined
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas[0].isIntersecting) {
          observador.disconnect()
          mostrar()
        }
      },
      { threshold: 0.2 },
    )
    observador.observe(raiz)

    return () => observador.disconnect()
  }, [])

  return (
    <section className="hero" id="inicio" ref={raizRef} aria-labelledby="hero-titulo">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="hero-badge" data-s style={{ '--d': '180ms' }}>
            <span className="hero-dot" aria-hidden="true" />
            {totalUnidades > 0
              ? `${totalUnidades} unidades disponibles`
              : 'Catálogo de autos y motos'}
          </p>

          <TituloAnimado />

          <p className="hero-lead" data-s style={{ '--d': '720ms' }}>
            Mirá el catálogo completo de autos y motos, compará precios y consultá por
            WhatsApp. Sin formularios, sin registros y sin vueltas.
          </p>

          <div className="hero-cta" data-s style={{ '--d': '820ms' }}>
            <button type="button" className="btn btn-primary" onClick={onVerCatalogo}>
              Ver catálogo
              <ArrowDown aria-hidden="true" />
            </button>
            <a
              className="btn btn-wa"
              href={enlaceWhatsApp()}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon />
              Consultar por WhatsApp
            </a>
          </div>

          <div className="hero-stats" data-s style={{ '--d': '920ms' }}>
            <div className="hero-stat">
              <b>{totalUnidades}</b>
              <span>unidades</span>
            </div>
            <div className="hero-stat">
              <b>{totalMarcas}</b>
              <span>marcas</span>
            </div>
            {totalCeroKm > 0 && (
              <div className="hero-stat">
                <b>{totalCeroKm}</b>
                <span>0 km</span>
              </div>
            )}
            <div className="hero-trust">
              <ShieldCheck aria-hidden="true" />
              <span>Atención directa, sin intermediarios</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <WheelMark className="hero-wheel" />
          <button
            type="button"
            className="hero-media"
            data-s
            style={{ '--d': '520ms' }}
            ref={botonRef}
            onClick={() => destacado && onVerUnidad(destacado, botonRef.current)}
            disabled={!destacado}
            aria-label={
              destacado
                ? `Ver ${destacado.marca} ${destacado.modelo} ${destacado.anio}`
                : 'Cargando unidad destacada'
            }
          >
            {destacado ? (
              <>
                <VehicleImage
                  src={destacado.foto}
                  alt={`${destacado.marca} ${destacado.modelo} ${destacado.anio}`}
                  tipo={destacado.tipo}
                  prioridad
                />
                <span className="hero-media-shade" aria-hidden="true" />
                <span className="hero-chip hero-chip-top">
                  <span className="hero-chip-dot" aria-hidden="true" />
                  Destacado
                </span>
                <span className="hero-chip hero-chip-type">
                  {etiquetaTipo(destacado.tipo)}
                </span>

                <span className="hero-media-info">
                  <span className="hero-media-brand">{destacado.marca}</span>
                  <span className="hero-media-model">
                    {destacado.modelo} · {destacado.anio}
                  </span>
                  <span className="hero-media-meta">
                    {formatearKm(destacado.km)} · {destacado.color}
                  </span>
                  <span className="hero-media-foot">
                    <span className="hero-media-price">{formatearPrecio(destacado)}</span>
                    <span className="hero-media-go">
                      Ver unidad
                      <ArrowUpRight aria-hidden="true" />
                    </span>
                  </span>
                </span>
              </>
            ) : (
              <span className="hero-media-skeleton skeleton" aria-hidden="true" />
            )}
          </button>

          <div className="hero-float" data-s style={{ '--d': '1050ms' }}>
            <span className="hero-float-ic" aria-hidden="true">
              <MessageCircle />
            </span>
            <span>
              <b>Consulta directa</b>
              <small>Respondemos por WhatsApp</small>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
