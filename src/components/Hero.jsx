// Lucian UX/UI Prompt #216 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#216
// Adaptado: portada simple, sin imagen ni animación de entrada.
import { ArrowDown } from 'lucide-react'
import { enlaceWhatsApp } from '../lib/catalogo'
import { WhatsAppIcon } from './icons'
import './Hero.css'

export function Hero({ onVerCatalogo }) {
  return (
    <section className="hero" id="inicio" aria-labelledby="hero-titulo">
      <div className="container">
        <h1 className="hero-h" id="hero-titulo">
          Tu próximo vehículo,
          <br />
          <span>sin vueltas.</span>
        </h1>

        <p className="hero-lead">
          Autos y motos seleccionados. Consultá disponibilidad y precio por WhatsApp.
        </p>

        <div className="hero-cta">
          <button type="button" className="btn btn-primary" onClick={onVerCatalogo}>
            Ver catálogo
            <ArrowDown aria-hidden="true" />
          </button>
          <a className="btn btn-ghost" href={enlaceWhatsApp()} target="_blank" rel="noreferrer">
            <WhatsAppIcon />
            WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}
