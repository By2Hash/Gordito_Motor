import { useCallback, useEffect, useState } from 'react'
import { cargarCatalogo, guardarCache, leerCache } from '../lib/catalogo'

export function useCatalogo() {
  const [inicial] = useState(() => leerCache())
  const [vehiculos, setVehiculos] = useState(inicial?.vehiculos ?? [])
  const [cargando, setCargando] = useState(!inicial)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const control = new AbortController()
    let vigente = true

    cargarCatalogo(control.signal)
      .then((lista) => {
        if (!vigente) return
        setVehiculos(lista)
        setError('')
        guardarCache(lista)
      })
      .catch((fallo) => {
        if (!vigente || fallo?.name === 'AbortError') return
        setError(fallo?.message || 'No pudimos cargar el catálogo.')
      })
      .finally(() => {
        if (!vigente) return
        setCargando(false)
        setActualizando(false)
      })

    return () => {
      vigente = false
      control.abort()
    }
    // `intento` permite reintentar sin desmontar el componente.
  }, [intento])

  const recargar = useCallback(() => {
    setActualizando(true)
    setError('')
    setIntento((valor) => valor + 1)
  }, [])

  return {
    vehiculos,
    cargando,
    actualizando,
    error,
    recargar,
  }
}
