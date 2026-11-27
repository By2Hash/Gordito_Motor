# Catálogo Gordito Automotores

Catálogo web de autos y motos. La gente ve las unidades con fotos, características y descripción y, con un botón, le escribe al vendedor por WhatsApp con los datos de la unidad ya cargados en el mensaje.

El dueño administra el catálogo de tres formas, y las tres quedan sincronizadas porque usan la misma planilla de Google Sheets:

1. **Panel `/admin`** (con contraseña): cargar, editar, ocultar o borrar unidades y subir fotos desde la compu o el celular.
2. **Directamente en la planilla de Google Sheets**: lo que cambie ahí se ve en la web y en el panel.
3. **Con su Excel**: desde el panel puede *importar* un `.xlsx` (el catálogo queda igual que el Excel: agrega, modifica y borra) y *descargar* el catálogo actual como `.xlsx`.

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
| API del panel | Google Apps Script (`apps-script/Code.gs`) | Alta/edición/baja en la planilla y fotos en Google Drive |
| Excel | `exceljs` (solo dentro de `/admin`) | Importar y exportar `.xlsx` |

> **No hay servidor propio ni base de datos paga.** La planilla es la base de datos y un Apps Script gratuito, pegado en la misma planilla, hace de API para el panel. Las fotos se guardan en una carpeta de Google Drive del cliente.

## Arquitectura

```
 Panel /admin ──POST (contraseña)──▶ Apps Script ──▶ Google Sheets ◀── edición manual
      │  Importar / Descargar .xlsx          │            │
      ▼                                      ▼            │
   Excel del cliente               Fotos en Google Drive  │
                                                          ▼
 Catálogo público  ◀──GET (al instante, o CSV como respaldo)──┘
      │
      ▼
 Botón "Consultar por WhatsApp" → https://wa.me/NUMERO?text=datos de la unidad + link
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
| `caracteristicas` | `GNC; Aire acondicionado; Único dueño` | Separadas por `;`. Se ven como etiquetas |
| `foto_url` | `https://... \| https://...` | Una o varias, separadas por `\|`. La primera es la principal |
| `descripcion` | `Muy cuidado, service al día` | Texto libre |
| `visible` | `SI` / `NO` | `NO` oculta la unidad (vendida) sin borrarla |
| `actualizado` | `2026-11-27T05:00:00Z` | La completa el panel solo |

Las columnas que falten las agrega el Apps Script solo. El orden no importa. Al importar un Excel también se aceptan títulos en castellano (`Año`, `Kilometraje`, `Fotos`, `Características`…) y filas de sección `AUTOS` / `MOTOS` para indicar el tipo.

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

### 2. Conectar el panel de administración (una sola vez)
1. Abrir la planilla → *Extensiones → Apps Script*.
2. Borrar lo que haya en `Código.gs` y pegar el contenido de [`apps-script/Code.gs`](apps-script/Code.gs). Guardar.
3. *Configuración del proyecto* (engranaje) → *Propiedades del script* → agregar `ADMIN_PASSWORD` con la contraseña del panel.
   Opcionales: `SHEET_NAME` (si el catálogo no está en la primera pestaña) y `PHOTOS_FOLDER_ID` (si se quiere usar una carpeta de Drive existente).
4. En el editor, elegir la función `configurar` y tocar *Ejecutar*. Google pide permisos (planilla y Drive): aceptarlos con la cuenta del cliente. Esto crea las columnas faltantes y la carpeta "Gordito Motors - Fotos".
5. *Implementar → Nueva implementación → Tipo: Aplicación web*.
   - Ejecutar como: **Yo** (la cuenta del cliente).
   - Quién tiene acceso: **Cualquier usuario**.
6. Copiar la URL que termina en `/exec` y cargarla como `VITE_API_URL` (en `.env` y en Cloudflare).

> Si más adelante se cambia `Code.gs`, hay que ir a *Implementar → Administrar implementaciones → Editar → Nueva versión* para que se aplique sin cambiar la URL.

**Seguridad:** todas las acciones de escritura piden la contraseña, que se valida en Google (no está en el código de la web). Después de 8 intentos fallidos el panel se bloquea 10 minutos. La lectura pública solo devuelve las unidades visibles.

### 3. Desarrollo
```bash
npm create vite@latest catalogo -- --template react
cd catalogo
npm install papaparse
npm install -D vite-plugin-pwa
npm run dev
```

Crear `.env`:
```
VITE_API_URL=https://script.google.com/macros/s/XXXX/exec
VITE_SHEET_CSV_URL=https://docs.google.com/spreadsheets/d/XXXX/edit?gid=0
VITE_WHATSAPP_NUMBER=5493510000000
```
`VITE_API_URL` hace que los cambios se vean al instante; `VITE_SHEET_CSV_URL` queda como respaldo si el Apps Script no responde. Con una sola de las dos alcanza para el catálogo, pero el panel necesita `VITE_API_URL`.
> El número va con código de país y área, sin `+` ni espacios.

El panel se abre en `http://localhost:5173/admin`.

### 4. Despliegue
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
4. Cargar las variables `VITE_API_URL`, `VITE_SHEET_CSV_URL` y `VITE_WHATSAPP_NUMBER` en *Settings → Environment variables*.
5. Cada `git push` a `main` redespliega automáticamente.

### 5. Uso diario (el cliente)
Entrar a `https://SU-DOMINIO/admin` con la contraseña.

| Acción | Cómo |
|---|---|
| Agregar unidad | *Nueva unidad* → completar datos, subir fotos, agregar características → *Publicar* |
| Cambiar precio o datos | Lápiz ✏️ en la unidad |
| Marcar vendida | Ojito 👁 (la oculta sin borrarla) |
| Borrar | Tacho 🗑 (también borra sus fotos de Drive) |
| Actualizar todo desde su Excel | *Importar Excel* → revisar el resumen (nuevas / con cambios / se borran) → *Aplicar cambios* |
| Llevarse el catálogo a Excel | *Descargar Excel* |
| Editar a mano | Directamente en la planilla de Google Sheets |

**Sincronización con Excel.** La fuente única es la planilla de Google Sheets: el panel, la planilla y la web siempre muestran lo mismo. Para trabajar con Excel, el circuito es *Descargar Excel → editar en la compu → Importar Excel*. Al importar, la web queda igual que el archivo: si borró una fila, la unidad se borra; si agregó una, se publica. Si el Excel no tiene columna de fotos o características, se conservan las que ya estaban cargadas (se reconocen por código o por marca + modelo + año). Si prefiere no usar archivos, puede abrir la planilla de Google directamente, que funciona como un Excel online y se refleja solo.

**WhatsApp.** El botón *Consultar por WhatsApp* del detalle abre un chat con el vendedor con este mensaje ya escrito: marca, modelo, año, km, color, precio publicado, código de la unidad y el link directo (`/?unidad=ID`) que abre esa misma unidad.

## PWA y offline

- `vite-plugin-pwa` genera el manifest y el service worker.
- Guardar la última lista descargada en `localStorage` para mostrar el catálogo al instante y sin conexión, y actualizarla en segundo plano.
- Incluir íconos 192×192 y 512×512 en el manifest.

## Pendientes / ideas futuras

- [x] Filtros por tipo, marca y búsqueda
- [x] Botón de WhatsApp general (consulta sin unidad específica)
- [x] Galería con varias fotos por unidad
- [x] Link directo a una unidad (`/?unidad=ID`)
- [x] Panel de admin con alta, edición, baja y fotos
- [x] Importar / exportar Excel
- [ ] Migrar a Neon (Postgres) si el volumen crece mucho
