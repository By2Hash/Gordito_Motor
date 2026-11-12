import { useEffect, useRef } from 'react'

/**
 * Réplica del comportamiento del header #212: transparente arriba de todo,
 * se vuelve sólido al bajar, se esconde al seguir bajando y vuelve al subir.
 * La barra fina de abajo marca el avance de lectura.
 */
export function useHeaderScroll(bloqueado = false) {
  const headerRef = useRef(null)
  const progressRef = useRef(null)

  useEffect(() => {
    const header = headerRef.current
    const barra = progressRef.current
    if (!header) return

    let ultimo = window.scrollY
    let acumulado = 0
    let pendiente = false

    const pintar = () => {
      pendiente = false
      const y = window.scrollY
      const delta = y - ultimo
      ultimo = y
      acumulado = (delta > 0) === (acumulado > 0) ? acumulado + delta : delta

      header.classList.toggle('is-solid', y > 20)
      if (bloqueado || y < 60) header.classList.remove('is-hide')
      else if (acumulado > 8) header.classList.add('is-hide')
      else if (acumulado < -6) header.classList.remove('is-hide')

      if (barra) {
        const alto = document.documentElement.scrollHeight - window.innerHeight
        const avance = alto > 0 ? Math.min(1, Math.max(0, y / alto)) : 0
        barra.style.transform = `scaleX(${avance.toFixed(4)})`
      }
    }

    const alScrollear = () => {
      if (pendiente) return
      pendiente = true
      window.requestAnimationFrame(pintar)
    }

    pintar()
    window.addEventListener('scroll', alScrollear, { passive: true })
    window.addEventListener('resize', alScrollear)

    return () => {
      window.removeEventListener('scroll', alScrollear)
      window.removeEventListener('resize', alScrollear)
    }
  }, [bloqueado])

  return { headerRef, progressRef }
}
