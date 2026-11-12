import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

const CLAVE = 'gordito:tema'

function temaInicial() {
  const actual = document.documentElement.dataset.theme
  if (actual === 'dark' || actual === 'light') return actual
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado === 'dark' || guardado === 'light') return guardado
  } catch {
    /* sin acceso a localStorage */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function useTema() {
  const [tema, setTema] = useState(temaInicial)

  useEffect(() => {
    document.documentElement.dataset.theme = tema
    try {
      localStorage.setItem(CLAVE, tema)
    } catch {
      /* sin acceso a localStorage */
    }
  }, [tema])

  const alternar = useCallback(
    (evento) => {
      const siguiente = tema === 'dark' ? 'light' : 'dark'
      const boton = evento?.currentTarget
      const caja = boton?.getBoundingClientRect()
      const x = caja ? caja.left + caja.width / 2 : window.innerWidth / 2
      const y = caja ? caja.top + caja.height / 2 : 0
      const radio = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      )
      const raiz = document.documentElement
      raiz.style.setProperty('--vt-x', `${x}px`)
      raiz.style.setProperty('--vt-y', `${y}px`)
      raiz.style.setProperty('--vt-r', `${radio}px`)

      const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!document.startViewTransition || reducido) {
        setTema(siguiente)
        return
      }

      document.startViewTransition(() => {
        flushSync(() => setTema(siguiente))
      })
    },
    [tema],
  )

  return { tema, alternar }
}
