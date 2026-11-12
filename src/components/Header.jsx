// Lucian UX/UI Prompt #212 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#212
// Lucian UX/UI Prompt #219 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#219
// Lucian UX/UI Prompt #286 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#286
import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useHeaderScroll } from '../hooks/useHeaderScroll'
import { enlaceWhatsApp, INSTAGRAM } from '../lib/catalogo'
import { InstagramIcon, WhatsAppIcon } from './icons'
import './Header.css'

const ENLACES = [
  { texto: 'Catálogo', destino: '#catalogo' },
  { texto: 'Autos', tipo: 'auto' },
  { texto: 'Motos', tipo: 'moto' },
  { texto: 'Cómo comprar', destino: '#como-comprar' },
  { texto: 'Contacto', destino: '#contacto' },
]

function desplazarA(destino) {
  const elemento = document.querySelector(destino)
  if (!elemento) return
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  elemento.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' })
}

export function Header({ tema, alternarTema, onTipo, enDetalle }) {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { headerRef, progressRef } = useHeaderScroll(menuAbierto || enDetalle)

  useEffect(() => {
    if (!menuAbierto) return undefined

    document.body.classList.add('no-scroll')
    const alPresionar = (evento) => {
      if (evento.key === 'Escape') setMenuAbierto(false)
    }
    const alRedimensionar = () => {
      if (window.innerWidth > 900) setMenuAbierto(false)
    }

    window.addEventListener('keydown', alPresionar)
    window.addEventListener('resize', alRedimensionar)

    return () => {
      document.body.classList.remove('no-scroll')
      window.removeEventListener('keydown', alPresionar)
      window.removeEventListener('resize', alRedimensionar)
    }
  }, [menuAbierto])

  const irA = (evento, enlace) => {
    evento.preventDefault()
    setMenuAbierto(false)
    if (enlace.tipo) onTipo(enlace.tipo)
    window.requestAnimationFrame(() => desplazarA(enlace.tipo ? '#catalogo' : enlace.destino))
  }

  return (
    <header className={`hd${menuAbierto ? ' is-menu' : ''}`} ref={headerRef}>
      <div className="hd-bar">
        <div className="container hd-inner">
          <a
            className="hd-logo"
            href="#inicio"
            onClick={(evento) => irA(evento, { destino: '#inicio' })}
            aria-label="Gordito Motors, ir al inicio"
          >
            <img src="/logo.png" alt="Gordito Motors" width="1200" height="328" />
          </a>

          <nav className="hd-nav" aria-label="Navegación principal">
            {ENLACES.map((enlace) => (
              <a
                key={enlace.texto}
                href={enlace.destino || '#catalogo'}
                className="hd-link"
                onClick={(evento) => irA(evento, enlace)}
              >
                {enlace.texto}
              </a>
            ))}
          </nav>

          <div className="hd-actions">
            <a
              className="hd-icon hd-ig"
              href={INSTAGRAM}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram de Gordito Motors"
              title="Seguinos en Instagram"
            >
              <InstagramIcon />
            </a>

            <button
              type="button"
              className="hd-icon hd-tema"
              onClick={alternarTema}
              aria-label={
                tema === 'dark' ? 'Cambiar al tema claro' : 'Cambiar al tema oscuro'
              }
              aria-pressed={tema === 'dark'}
              title={tema === 'dark' ? 'Tema claro' : 'Tema oscuro'}
            >
              <span className="hd-tema-ic" aria-hidden="true">
                <svg className="hd-sol" viewBox="0 0 18 18">
                  <circle cx="9" cy="9" r="3.4" fill="currentColor" />
                  <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M9 1.6v1.7M9 14.7v1.7M1.6 9h1.7M14.7 9h1.7M3.8 3.8l1.2 1.2M13 13l1.2 1.2M3.8 14.2L5 13M13 5l1.2-1.2" />
                  </g>
                </svg>
                <svg className="hd-luna" viewBox="0 0 18 18">
                  <path
                    d="M15.2 11a6.3 6.3 0 0 1-8.2-8.2 6.3 6.3 0 1 0 8.2 8.2z"
                    fill="currentColor"
                  />
                </svg>
              </span>
            </button>

            <a
              className="btn btn-primary btn-sm hd-wa"
              href={enlaceWhatsApp()}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              className="hd-burger"
              aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuAbierto}
              aria-controls="menu-movil"
              onClick={() => setMenuAbierto((abierto) => !abierto)}
            >
              <span aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </button>
          </div>
        </div>
        <div className="hd-progress" ref={progressRef} aria-hidden="true" />
      </div>

      <div
        id="menu-movil"
        className={`hd-menu${menuAbierto ? ' is-open' : ''}`}
        aria-hidden={!menuAbierto}
        inert={!menuAbierto}
      >
        <div className="hd-menu-in">
          <p className="hd-menu-label">Menú</p>
          <ul className="hd-menu-list">
            {ENLACES.map((enlace, indice) => (
              <li key={enlace.texto} style={{ '--i': indice }}>
                <a
                  href={enlace.destino || '#catalogo'}
                  onClick={(evento) => irA(evento, enlace)}
                >
                  <span>{enlace.texto}</span>
                  <ArrowRight aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>

          <div className="hd-menu-foot">
            <a
              className="btn btn-wa btn-block"
              href={enlaceWhatsApp()}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon />
              Escribinos por WhatsApp
            </a>
            <a
              className="btn btn-ghost btn-block"
              href={INSTAGRAM}
              target="_blank"
              rel="noreferrer"
            >
              <InstagramIcon />
              @gorditoautomotores
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
