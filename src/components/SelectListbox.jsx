// Lucian UX/UI Prompt #031 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#031
import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import './SelectListbox.css'

/**
 * Listbox de #031 adaptado a los filtros del catálogo: misma apertura,
 * resaltado deslizante, teclado y búsqueda por letra.
 */
export function SelectListbox({ etiqueta, valor, opciones, onCambiar, icono }) {
  const id = useId()
  const raizRef = useRef(null)
  const botonRef = useRef(null)
  const listaRef = useRef(null)
  const resaltadoRef = useRef(null)
  const valorRef = useRef(null)
  const itemsRef = useRef([])
  const escritoRef = useRef('')
  const temporizadorRef = useRef(null)

  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(0)

  const indiceSeleccionado = Math.max(
    0,
    opciones.findIndex((opcion) => opcion.valor === valor),
  )
  const actual = opciones[indiceSeleccionado]
  const idLista = `${id}-lista`

  const marcar = (indice) => {
    setActivo(indice)
    const lista = listaRef.current
    const item = itemsRef.current[indice]
    if (resaltadoRef.current) {
      resaltadoRef.current.style.setProperty('--i', indice)
    }
    if (lista && item) {
      const arriba = item.offsetTop - 6
      const abajo = arriba + item.offsetHeight + 6
      if (arriba < lista.scrollTop) lista.scrollTop = arriba
      else if (abajo > lista.scrollTop + lista.clientHeight) {
        lista.scrollTop = abajo - lista.clientHeight
      }
    }
  }

  const abrir = () => {
    setAbierto(true)
    marcar(indiceSeleccionado)
    window.requestAnimationFrame(() => {
      listaRef.current?.focus({ preventScroll: true })
    })
  }

  const cerrar = (devolverFoco = false) => {
    setAbierto(false)
    if (devolverFoco) botonRef.current?.focus({ preventScroll: true })
  }

  const elegir = (indice) => {
    const opcion = opciones[indice]
    if (!opcion) return
    onCambiar(opcion.valor)
    if (
      valorRef.current?.animate &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      valorRef.current.animate(
        [
          { transform: 'translateY(8px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 380, easing: 'cubic-bezier(.34,1.45,.64,1)' },
      )
    }
    cerrar(true)
  }

  useEffect(() => {
    const alTocarFuera = (evento) => {
      if (raizRef.current && !raizRef.current.contains(evento.target)) {
        setAbierto(false)
      }
    }
    document.addEventListener('pointerdown', alTocarFuera)
    return () => document.removeEventListener('pointerdown', alTocarFuera)
  }, [])

  useEffect(() => {
    return () => clearTimeout(temporizadorRef.current)
  }, [])

  const alTeclear = (evento) => {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault()
      marcar(Math.min(opciones.length - 1, activo + 1))
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault()
      marcar(Math.max(0, activo - 1))
    } else if (evento.key === 'Home') {
      evento.preventDefault()
      marcar(0)
    } else if (evento.key === 'End') {
      evento.preventDefault()
      marcar(opciones.length - 1)
    } else if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault()
      elegir(activo)
    } else if (evento.key === 'Escape') {
      evento.preventDefault()
      cerrar(true)
    } else if (evento.key === 'Tab') {
      cerrar(false)
    } else if (evento.key.length === 1) {
      escritoRef.current += evento.key.toLowerCase()
      clearTimeout(temporizadorRef.current)
      temporizadorRef.current = setTimeout(() => {
        escritoRef.current = ''
      }, 600)
      const encontrado = opciones.findIndex((opcion) =>
        `${opcion.etiqueta} ${opcion.valor}`
          .toLowerCase()
          .trim()
          .startsWith(escritoRef.current),
      )
      if (encontrado >= 0) marcar(encontrado)
    }
  }

  if (!actual) return null

  return (
    <div className={`pick${abierto ? ' is-open' : ''}`} ref={raizRef}>
      <span className="pick-lab" id={`${id}-lab`}>
        {etiqueta}
      </span>
      <button
        type="button"
        className="pick-btn"
        ref={botonRef}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={idLista}
        aria-labelledby={`${id}-lab ${id}-valor`}
        onClick={() => (abierto ? cerrar(true) : abrir())}
        onKeyDown={(evento) => {
          if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
            evento.preventDefault()
            if (!abierto) abrir()
          }
        }}
      >
        <span className="pick-ic" aria-hidden="true">
          {icono}
        </span>
        <span className="pick-v" ref={valorRef} id={`${id}-valor`}>
          <b>{actual.etiqueta}</b>
          {actual.meta && <small>{actual.meta}</small>}
        </span>
        <ChevronDown className="pick-car" aria-hidden="true" />
      </button>

      <ul
        className={`pick-list${abierto ? ' is-open' : ''}`}
        id={idLista}
        role="listbox"
        tabIndex={-1}
        ref={listaRef}
        aria-labelledby={`${id}-lab`}
        aria-activedescendant={abierto ? `${id}-op-${activo}` : undefined}
        onKeyDown={alTeclear}
        onBlur={() => {
          window.setTimeout(() => {
            if (!raizRef.current?.contains(document.activeElement)) setAbierto(false)
          }, 0)
        }}
      >
        <li className="pick-hl" role="presentation" aria-hidden="true" ref={resaltadoRef} />
        {opciones.map((opcion, indice) => (
          <li
            key={opcion.valor}
            id={`${id}-op-${indice}`}
            ref={(nodo) => {
              itemsRef.current[indice] = nodo
            }}
            role="option"
            aria-selected={opcion.valor === valor}
            className="pick-o"
            onPointerMove={() => {
              if (activo !== indice) marcar(indice)
            }}
            onClick={() => elegir(indice)}
          >
            <span className="pick-o-label">{opcion.etiqueta}</span>
            {opcion.meta && <small>{opcion.meta}</small>}
            <Check className="pick-ck" aria-hidden="true" />
          </li>
        ))}
      </ul>
    </div>
  )
}
