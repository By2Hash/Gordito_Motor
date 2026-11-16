import { useCallback, useEffect, useState } from 'react'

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

  const alternar = useCallback(() => {
    setTema((actual) => (actual === 'dark' ? 'light' : 'dark'))
  }, [])

  return { tema, alternar }
}
