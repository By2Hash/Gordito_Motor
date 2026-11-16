# Catálogo Gordito Automotores

Catálogo web de autos y motos. La gente ve las unidades con su descripción y, con un botón, envía una consulta por WhatsApp con un mensaje predefinido. El cliente administra el catálogo desde Google Sheets, sin tocar código.

## Stack

| Capa | Tecnología | Para qué |
|---|---|---|
| Frontend | React + Vite | Interfaz del catálogo |
| PWA | `vite-plugin-pwa` | Instalable en el celular y uso offline |
| Datos | Google Sheets (export CSV) | "Base de datos" editable por el cliente |
| Parseo | `papaparse` | Convertir el CSV a objetos JS |
| Hosting | Cloudflare Pages | Deploy gratis y automático |
| Versionado | Git + GitHub | Código y deploy continuo |
| Contacto | `wa.me` (link de WhatsApp) | Botón de consulta, sin backend |

> **No hay backend ni base de datos tradicional.** Con ~20–100 unidades, Sheets alcanza. Si en el futuro se necesita panel de admin, login o gran volumen, se puede migrar a Neon (Postgres) y una Cloudflare Pages Function.

## Arquitectura

```
Cliente edita Google Sheets
        │  (CSV publicado en la web)
        ▼
React + Vite + PWA  ──push──▶  GitHub  ──deploy automático──▶  Cloudflare Pages
        │
        ▼
Botón "Consultar" → https://wa.me/NUMERO?text=MENSAJE
```

## Estructura de la hoja de Google Sheets

Una sola pestaña, una fila por vehículo, con estas columnas (los nombres deben coincidir):

| Columna | Ejemplo | Notas |
|---|---|---|
| `id` | `1` | Único |
| `tipo` | `auto` / `moto` | Reemplaza los títulos "AUTOS" y "MOTOS" |
| `marca` | `RENAULT` | Sin espacios sobrantes |
| `modelo` | `CLIO MIO 1.5 5 PTAS` | |
| `anio` | `2015` | Número |
| `km` | `145000` | Número; `0` si es 0 km |
| `color` | `GRIS PLATA` | |
| `precio` | `11500000` | **Solo número**, sin `$` ni puntos |
| `moneda` | `ARS` / `USD` | |
| `estado` | `ALISTADO` | |
| `foto_url` | `https://...` | Foto principal |
| `descripcion` | `Único dueño, GNC` | Texto libre |
| `visible` | `SI` / `NO` | `NO` oculta la unidad (vendida) sin borrarla |

**Reglas para no romper la web:**
- Sin filas vacías entre datos.
- Precios y km solo con números.
- Una sola fila de encabezados, en la fila 1.

## Flujo de trabajo

### 1. Preparar los datos (una sola vez)
1. Limpiar el Excel según la estructura de arriba.
2. Subirlo a Google Sheets (*Archivo → Importar*).
3. Compartir: *Archivo → Compartir → Cualquier persona con el enlace*. La app descarga la hoja como CSV desde la URL de edición (`/edit?gid=0`); también acepta una URL publicada (`/pubhtml`).

> Si la hoja deja de ser accesible públicamente, el catálogo usa la última copia guardada en el dispositivo y muestra un aviso con el botón de reintentar.

### 2. Desarrollo
```bash
npm create vite@latest catalogo -- --template react
cd catalogo
npm install papaparse
npm install -D vite-plugin-pwa
npm run dev
```

Crear `.env` (no subir a Git si la URL fuese privada; en este caso es pública):
```
VITE_SHEET_CSV_URL=https://docs.google.com/spreadsheets/d/e/XXXX/pub?output=csv
VITE_WHATSAPP_NUMBER=5493810000000
```
> El número va con código de país y área, sin `+` ni espacios.

Lectura de datos:
```js
import Papa from "papaparse";

export async function cargarCatalogo() {
  const res = await fetch(import.meta.env.VITE_SHEET_CSV_URL);
  const csv = await res.text();
  const { data } = Papa.parse(csv, { header: true, skipEmptyLines: true });
  return data.filter((v) => v.visible?.trim().toUpperCase() === "SI");
}
```

Botón de WhatsApp:
```js
const linkWhatsApp = (v) =>
  `https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola! Me interesa el ${v.marca} ${v.modelo} ${v.anio}. ¿Sigue disponible? ¿A qué precio está?`
  )}`;
```

### 3. Despliegue
1. Crear el repo en GitHub y subir el código:
   ```bash
   git init && git add . && git commit -m "primer commit"
   git remote add origin https://github.com/USUARIO/catalogo.git
   git push -u origin main
   ```
2. En Cloudflare: *Workers & Pages → Create → Pages → Connect to Git* → elegir el repo.
3. Configuración de build:
   - Framework: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
4. Cargar las variables `VITE_SHEET_CSV_URL` y `VITE_WHATSAPP_NUMBER` en *Settings → Environment variables*.
5. Cada `git push` a `main` redespliega automáticamente.

### 4. Uso diario (el cliente)
| Acción | Cómo |
|---|---|
| Agregar unidad | Nueva fila en Sheets |
| Cambiar precio | Editar la celda |
| Marcar vendida | `visible` = `NO` |
| Nuevo catálogo del mes | Reemplazar los datos en la misma hoja |

Los cambios se ven en la web en pocos minutos (Google cachea el CSV). **No hace falta tocar código ni hacer deploy.**

## PWA y offline

- `vite-plugin-pwa` genera el manifest y el service worker.
- Guardar la última lista descargada en `localStorage` para mostrar el catálogo al instante y sin conexión, y actualizarla en segundo plano.
- Incluir íconos 192×192 y 512×512 en el manifest.

## Pendientes / ideas futuras

- [x] Filtros por tipo, marca y búsqueda
- [x] Botón de WhatsApp general (consulta sin unidad específica)
- [ ] Galería con varias fotos por unidad
- [ ] Compartir una unidad con link directo
- [ ] Migrar a Neon + panel de admin si el volumen crece
