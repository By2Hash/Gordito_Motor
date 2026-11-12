import { useCallback, useEffect, useState } from 'react'
import { cargarCatalogo, guardarCache, leerCache } from '../lib/catalogo'
import { VEHICULOS_DEMO } from '../lib/demo'

export function useCatalogo() {
  const [inicial] = useState(() => leerCache())
  const [vehiculos, setVehiculos] = useState(inicial?.vehiculos ?? [])
  const [cargando, setCargando] = useState(!inicial)
  const [actualizando, setActualizando] = useState(true)
  const [error, setError] = useState(false)
  const [mensajeError, setMensajeError] = useState('')
  const [origen, setOrigen] = useState(inicial ? 'cache' : 'cargando')
  const [actualizado, setActualizado] = useState(inicial?.actualizado ?? null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const control = new AbortController()
    let vigente = true

    setActualizando(true)

    cargarCatalogo(control.signal)
      .then((lista) => {
        if (!vigente) return
        setVehiculos(lista)
        setOrigen('sheet')
        setError(false)
        setMensajeError('')
        guardarCache(lista)
        setActualizado(new Date().toISOString())
      })
      .catch((fallo) => {
        if (!vigente || fallo?.name === 'AbortError') return
        setError(true)
        setMensajeError(fallo?.message || 'No pudimos cargar el catálogo.')
        if (inicial?.vehiculos?.length || leerCache()) {
          setOrigen('cache')
        } else {
          setVehiculos(VEHICULOS_DEMO)
          setOrigen('demo')
        }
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
    // `intento` permite reintentar sin volver a montar el componente.
    // `inicial` queda fijo: es la copia guardada al abrir la página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intento])

  const recargar = useCallback(() => setIntento((valor) => valor + 1), [])

  return {
    vehiculos,
    cargando,
    actualizando,
    error,
    mensajeError,
    origen,
    actualizado,
    recargar,
  }
}
