import { useState } from 'react'
import { Bike, CarFront } from 'lucide-react'
import './VehicleImage.css'

export function VehicleImage({ src, alt, tipo = 'auto', prioridad = false, className = '' }) {
  const [srcFallida, setSrcFallida] = useState(null)
  const fallo = !src || srcFallida === src

  if (fallo) {
    return (
      <span className={`vimg vimg-fallback ${className}`.trim()} role="img" aria-label={alt}>
        {tipo === 'moto' ? (
          <Bike className="vimg-icon" aria-hidden="true" />
        ) : (
          <CarFront className="vimg-icon" aria-hidden="true" />
        )}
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
      onError={() => setSrcFallida(src)}
    />
  )
}
