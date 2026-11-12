import { useEffect, useState } from 'react'
import { Bike, CarFront } from 'lucide-react'
import './VehicleImage.css'

export function VehicleImage({ src, alt, tipo = 'auto', prioridad = false, className = '' }) {
  const [fallo, setFallo] = useState(false)

  useEffect(() => {
    setFallo(false)
  }, [src])

  if (!src || fallo) {
    return (
      <span className={`vimg vimg-fallback ${className}`.trim()} role="img" aria-label={alt}>
        <span className="vimg-glow" aria-hidden="true" />
        {tipo === 'moto' ? (
          <Bike className="vimg-icon" aria-hidden="true" />
        ) : (
          <CarFront className="vimg-icon" aria-hidden="true" />
        )}
        <span className="vimg-text">Foto no disponible</span>
      </span>
    )
  }

  return (
    <img
      className={`vimg ${className}`.trim()}
      src={src}
      alt={alt}
      loading={prioridad ? 'eager' : 'lazy'}
      fetchPriority={prioridad ? 'high' : 'auto'}
      decoding="async"
      onError={() => setFallo(true)}
    />
  )
}
