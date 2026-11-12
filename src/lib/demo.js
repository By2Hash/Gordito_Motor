/**
 * Catálogo de ejemplo. Solo se usa cuando no hay conexión con la planilla
 * y tampoco existe una copia guardada en el dispositivo. Sirve para que la
 * página nunca quede vacía mientras se termina de publicar el Google Sheet.
 */
const foto = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`

export const VEHICULOS_DEMO = [
  {
    id: 'demo-1',
    tipo: 'auto',
    marca: 'Volkswagen',
    modelo: 'Gol Trend 1.6 Comfortline',
    anio: 2018,
    km: 78000,
    color: 'Blanco',
    precio: 15900000,
    moneda: 'ARS',
    estado: 'ALISTADO',
    foto: foto('photo-1549317661-bd32c8ce0db2'),
    descripcion:
      'Único dueño, service oficial al día y cubiertas nuevas. Ideal para uso diario en ciudad.',
  },
  {
    id: 'demo-2',
    tipo: 'auto',
    marca: 'Ford',
    modelo: 'Mustang GT 5.0 V8',
    anio: 2019,
    km: 32000,
    color: 'Rojo',
    precio: 48000,
    moneda: 'USD',
    estado: 'ALISTADO',
    foto: foto('photo-1494976388531-d1058494cdd8'),
    descripcion:
      'Impecable, con mantenimiento al día y escape deportivo. Una unidad para disfrutar los fines de semana.',
  },
  {
    id: 'demo-3',
    tipo: 'auto',
    marca: 'Chevrolet',
    modelo: 'Camaro SS 6.2 V8',
    anio: 2018,
    km: 28500,
    color: 'Amarillo',
    precio: 52000,
    moneda: 'USD',
    estado: 'ALISTADO',
    foto: foto('photo-1552519507-da3b142c6e3d'),
    descripcion:
      'Edición especial, caja automática y techo corredizo. Recibimos consultas por permuta.',
  },
  {
    id: 'demo-4',
    tipo: 'auto',
    marca: 'Porsche',
    modelo: '911 Carrera 3.0',
    anio: 2021,
    km: 8400,
    color: 'Gris',
    precio: 129000,
    moneda: 'USD',
    estado: 'ALISTADO',
    foto: foto('photo-1503376780353-7e6692767b70'),
    descripcion:
      'Como nuevo, con historial completo y cobertura oficial. Unidad exclusiva disponible en showroom.',
  },
  {
    id: 'demo-5',
    tipo: 'moto',
    marca: 'Honda',
    modelo: 'CB650R Neo Sports Café',
    anio: 2022,
    km: 12500,
    color: 'Negro',
    precio: 6800000,
    moneda: 'ARS',
    estado: 'ALISTADO',
    foto: foto('photo-1558981403-c5f9899a28bc'),
    descripcion:
      'Cuatro cilindros, ABS de serie y escape original. Service completo recién realizado.',
  },
  {
    id: 'demo-6',
    tipo: 'moto',
    marca: 'Yamaha',
    modelo: 'MT-03 ABS',
    anio: 2021,
    km: 19800,
    color: 'Azul',
    precio: 7900000,
    moneda: 'ARS',
    estado: 'ALISTADO',
    foto: foto('photo-1568772585407-9361f9bf3a87'),
    descripcion:
      'Moto escuela ideal para dar el salto a mayor cilindrada. Cubiertas y kit de arrastre nuevos.',
  },
  {
    id: 'demo-7',
    tipo: 'moto',
    marca: 'Royal Enfield',
    modelo: 'Himalayan 411 Adventure',
    anio: 2022,
    km: 9400,
    color: 'Verde',
    precio: 8400000,
    moneda: 'ARS',
    estado: 'ALISTADO',
    foto: foto('photo-1591637333184-19aa84b3e01f'),
    descripcion:
      'Preparada para viaje: parabrisas, defensas y baúl trasero. Lista para la ruta.',
  },
  {
    id: 'demo-8',
    tipo: 'moto',
    marca: 'Motomel',
    modelo: 'Skua 250 Pro',
    anio: 2023,
    km: 0,
    color: 'Blanco',
    precio: 2300000,
    moneda: 'ARS',
    estado: '0 KM',
    foto: foto('photo-1449426468159-d96dbf08f19f'),
    descripcion:
      '0 kilómetro, patentada y con garantía oficial. Consultá por financiación y entrega inmediata.',
  },
]
