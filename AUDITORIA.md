# Auditoría técnica — Campus Limpio UAGRM

**Fecha:** 2026-12-15
**Rama analizada:** `feat/mejoras-uagrm` (commit `083addb`)
**Alcance:** auditoría estática de solo lectura sobre `src/`, configuración y lockfile. No se ejecutó build ni se instalaron dependencias (`node_modules/` no existe en el entorno auditado).
**Método:** lectura directa de los 26 archivos de `src/`, `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `.gitignore`.

---

## 1. Stack y arquitectura

### 1.1 Dependencias declaradas (verificadas en `package.json` y `package-lock.json`)

| Paquete | Versión | Uso real en `src/` |
|---|---|---|
| `next` | 16.2.7 | Framework (App Router) |
| `react` / `react-dom` | 19.2.4 | UI |
| `typescript` | ^5 | `strict: true` |
| `tailwindcss` | ^4 (vía `@tailwindcss/postcss`) | Estilos |
| `framer-motion` | 12.40.0 | 2 archivos (`Hero`, `ScrollReveal`) |
| `react-hot-toast` | 2.6.0 | 4 archivos (feedback de formulario) |
| `react-select` | 5.10.2 | **0 archivos — dependencia muerta** |
| `@supabase/supabase-js` | 2.107.0 | **0 archivos — instalada, nunca importada** |
| `@supabase/ssr` | 0.10.3 | **0 archivos — instalada, nunca importada** |
| `@supabase/auth-helpers-nextjs` | 0.15.0 | **0 archivos y además obsoleta** (reemplazada oficialmente por `@supabase/ssr`) |

> **Hallazgo:** se declaran 3 dependencias de backend (Supabase) y 1 de formularios (`react-select`) que no se usan en ninguna línea. El `package-lock.json` las resuelve (9 entradas `node_modules/@supabase`), así que `npm ci` instala ~15–20 MB de código nunca ejecutado.

### 1.2 Estructura

```
src/
├── app/
│   ├── layout.tsx            metadata + Toaster + Google Fonts por <link>
│   ├── page.tsx              'use client' — compone las 11 secciones
│   ├── globals.css           174 líneas, tokens @theme + clases utilitarias
│   └── components/
│       ├── layout/           Navbar, Footer
│       └── ui/               Button, ScrollReveal, Card (0 bytes), GlassCard (0 bytes)
├── sections/                 8 secciones de landing (Hero, RadarDashboard, ...)
├── modules/report/           ← único módulo de dominio real
│   ├── components/           ReportForm (409 líneas), PermissionModal, LocationBadge
│   ├── hooks/                useCamera, usePermissionFlow, useReportForm
│   └── services/             permissionService, reportService
└── hooks/useScrollReveal.ts  (0 bytes, no importado)
```

**Arquitectura efectiva: una landing page estática con un formulario que apunta a la nada.**

Buenas decisiones que sí existen: separación `components/hooks/services` en el módulo `report`, tokens de diseño en `globals.css` vía `@theme` de Tailwind 4, y aliases `@/*` en `tsconfig`.

### 1.3 Renderizado

`src/app/page.tsx:1` declara `'use client'`. En App Router un componente cliente **arrastra a todo su árbol**, por lo que las 11 secciones se hidratan en cliente. Resultado: cero Server Components, cero streaming, HTML inicial vacío de contenido y todo el peso de React + framer-motion en el bundle del navegador.

### 1.4 Base de datos y almacenamiento de imágenes

**No existen.**

- No hay `src/app/api/` (confirmado: `NO src/app/api — no backend routes`).
- No hay `.env`, `.env.local` ni `.env.example` en el repositorio.
- `grep "process.env"` sobre `src/` → **0 resultados**. Ninguna variable de entorno se lee en todo el código.
- `next.config.ts` está vacío (solo el template).

**Conclusión: el proyecto no tiene capa de persistencia de ningún tipo.** No hay dónde se guarden la foto, las coordenadas ni el número de registro.

### 1.5 Configuración de despliegue en Vercel

- No hay `vercel.json`, ni directorio `.vercel/`, ni workflows de CI.
- `.gitignore` excluye `.vercel` y `.env*` (correcto).
- El despliegue es el default de Next.js: `next build` + `next start`.
- **Restricción crítica de la plataforma:** las Vercel Functions aceptan cuerpos de petición de **4.5 MB por defecto**; por encima devuelven `413 FUNCTION_PAYLOAD_TOO_LARGE`. Ampliar a 20 MiB exige fluid compute + memoria Performance (4 GB), disponible solo en planes Pro/Enterprise. Una foto de cámara de móvil sin comprimir supera ese límite con facilidad.

---

## 2. Flujo de "Transmitir Reporte"

### 2.1 Traza completa, paso a paso

| # | Paso | Archivo:línea |
|---|---|---|
| 1 | Clic en `TRANSMITIR REPORTE` | `ReportForm.tsx:374` |
| 2 | `onSubmit` → `handleSubmit` | `ReportForm.tsx:142` |
| 3 | `validateAllFields()` valida 5 campos | `ReportForm.tsx:53` |
| 4 | `submitReport(photo)` | `ReportForm.tsx:152` |
| 5 | `setIsSubmitting(true)` | `useReportForm.ts:72` |
| 6 | `sendReport(data, photo)` | `useReportForm.ts:75` |
| 7 | Construye `FormData` con 6 campos de texto | `reportService.ts:18-26` |
| 8 | Adjunta el `File` de la foto | `reportService.ts:29-31` |
| 9 | **`fetch('https://tu-backend.com/api/reports')`** | **`reportService.ts:34`** |
| 10 | Si `!response.ok` → lanza error | `reportService.ts:39-42` |
| 11 | `catch` genérico → mensaje fijo | `useReportForm.ts:99-101` |
| 12 | Toast de error al usuario | `ReportForm.tsx:166` |

### 2.2 Ruta de la foto

1. `requestCamera()` obtiene `getUserMedia({ video: { facingMode: 'environment' } })` — `permissionService.ts:27-34`.
2. `capturePhoto()` dibuja el frame del `<video>` en un `<canvas>` **a resolución nativa de la cámara** (`canvas.width = videoElement.videoWidth`) — `permissionService.ts:44-46`.
3. `canvas.toBlob(..., 'image/jpeg', 0.9)` — `permissionService.ts:48-53`. **Calidad 0.9 sin redimensionar.**
4. Se envuelve en `new File([blob], 'report_<timestamp>.jpg')` — `permissionService.ts:50`.
5. Estado en `useCamera` (`photo`, `photoPreview`) — `useCamera.ts:74-75`.
6. Viaja como `multipart/form-data` en el campo `photo` — `reportService.ts:30`.

**La foto se envía como `File` binario dentro de `FormData`. NO se convierte a Base64 en ningún punto del flujo.** (Ver §3.2.)

### 2.3 Ruta de las coordenadas

1. `navigator.permissions.query({ name: 'geolocation' })` pre-chequeo — `usePermissionFlow.ts:42-57`.
2. `requestLocation()` → `getCurrentPosition` con `enableHighAccuracy: true` — `permissionService.ts:14-23`.
3. Callback `onLocationSuccess` → `setLocationCoords(lat, lon)` — `ReportForm.tsx:115-119`.
4. Estado `location` en `useReportForm.ts:29-32`.
5. Serialización: `formData.append('latitude', String(data.latitude))` — `reportService.ts:25`.
6. Se muestra en `LocationBadge` (`ReportForm.tsx:337`).

### 2.4 Ruta del número de registro

1. Input `inputMode="numeric"` + `pattern="[0-9]*"` — `ReportForm.tsx:235-237`.
2. Saneado en cada tecla: `value.replace(/[^0-9]/g, '')` — `ReportForm.tsx:172`.
3. Validación: solo dígitos y `length >= 6` — `ReportForm.tsx:73-79`.
4. Estado `formData.registerNumber` — `useReportForm.ts:24`.
5. Envío: `formData.append('registerNumber', ...)` — `reportService.ts:22`.

### 2.5 Destino final

**Ninguno.** La petición sale del navegador hacia `https://tu-backend.com/api/reports`, un dominio placeholder escrito a mano. No hay tabla, ni bucket, ni endpoint que la reciba. Los datos se pierden en el `catch`.

---

## 3. Causa raíz del fallo en producción

### 3.1 Causa raíz confirmada

```ts
// src/modules/report/services/reportService.ts:33-37
// Cambia esta URL por la de tu backend
const response = await fetch('https://tu-backend.com/api/reports', {
  method: 'POST',
  body: formData,
})
```

**`tu-backend.com` es un dominio de ejemplo, no un backend.** El comentario en la línea 33 lo admite explícitamente: el autor dejó un marcador de posición y nunca lo reemplazó. La petición falla en la resolución DNS y `fetch` rechaza con `TypeError: Failed to fetch`, que se captura en `useReportForm.ts:99` y se convierte en un toast genérico.

El usuario ve *"Error al enviar el reporte. Intenta nuevamente."* — un mensaje que **oculta la causa real** y hace pensar en un problema de red del estudiante.

### 3.2 Hipótesis descartadas (con evidencia)

| Hipótesis | Veredicto | Evidencia |
|---|---|---|
| **Variables `.env` faltantes** | ❌ No es la causa | No existe `.env` ni `.env.example`, pero tampoco hay **ninguna** lectura de `process.env` en `src/`. No hay variable que falte porque el código nunca espera una: la URL está hardcodeada en `reportService.ts:34`. |
| **Peso de la imagen en Base64** | ❌ No es la causa, y el diagnóstico es incorrecto | La foto **nunca se convierte a Base64**. Se envía como `File` dentro de `FormData` (`reportService.ts:29-31`). Además, el `fetch` nunca alcanza un servidor, así que el tamaño es irrelevante en este fallo. |
| **Reglas vencidas (RLS/Firebase)** | ❌ No es la causa | No hay Supabase ni Firebase configurados, ni esquema, ni reglas. `grep "@supabase"` en `src/` → 0 archivos. |
| **CORS** | ❌ No es la causa | CORS se evalúa *después* de que la petición llega a un servidor real. Aquí no hay servidor: el DNS falla antes. Un error CORS solo podría aparecer si el dominio existiera y bloqueara el origen. |
| **API/backend caído** | ⚠️ Parcialmente correcto pero impreciso | No es que esté "caído": **nunca existió**. No hay `src/app/api/`, no hay servicio externo declarado en el repo, no hay variables de conexión. |

### 3.3 Factores agravantes (por qué el fallo es tan difícil de diagnosticar)

1. **Error enmascarado.** `useReportForm.ts:99-101` descarta `err.message` y devuelve un string fijo. El error real (`Failed to fetch`) se pierde.
2. **Validación duplicada e inconsistente.** Existen dos validadores: `validateAllFields()` (`ReportForm.tsx:53`, sí se usa) y `validateForm()` (`useReportForm.ts:46`, **nunca se llama**). Dos fuentes de verdad para la misma regla.
3. **`submitReport` no valida.** Depende exclusivamente de que la UI ya haya validado. Cualquier llamada programática envía datos sin validar.
4. **Sin backend propio.** Aun corrigiendo la URL, no hay endpoint que reciba el `POST`.

### 3.4 Fallo secundario que aparecerá inmediatamente después de arreglar la URL

Aunque se cree un Route Handler en Vercel, **la foto sin comprimir superará el límite de 4.5 MB** de las Vercel Functions en un porcentaje alto de cámaras móviles modernas (12–48 MP a calidad JPEG 0.9). El servidor respondería `413 FUNCTION_PAYLOAD_TOO_LARGE`. Esto convierte la compresión en cliente (§5.4) en requisito bloqueante, no en optimización opcional.

---

## 4. Puntos débiles y código genérico

### 4.1 Datos hardcodeados

| Ubicación | Contenido | Problema |
|---|---|---|
| `reportService.ts:34` | `https://tu-backend.com/api/reports` | Placeholder de producción |
| `RadarDashboard.tsx:89` | `99.4%` uptime | Métrica inventada presentada como real |
| `RadarDashboard.tsx:99` | `4,252` nodos | Ídem — un campus no tiene 4.252 nodos |
| `RadarDashboard.tsx:108` | `18%` saturación | Ídem |
| `RadarDashboard.tsx:5-54` | 6 puntos con `top`/`left` en porcentaje | Posiciones decorativas arbitrarias, sin relación con el campus |
| `RadarDashboard.tsx:119-150` | "Bloque A - Entrada", "Lab de Redes - P2", "hace 8m", "hace 24m" | Alertas falsas |
| `useReportForm.ts:5-19` | `userTypes`, `incidentTypes` | Catálogos en constante de módulo; no escalan a facultades/zonas |
| `ReportForm.tsx:243` | `placeholder="Ej. 219000000"` | Sugiere un formato de registro no verificado contra el padrón |
| `Hero.tsx:54` | Imagen hospedada en `lh3.googleusercontent.com` | Hotlink a un asset ajeno; puede romperse o bloquearse |
| `layout.tsx:6-17` | Metadata estática | Sin `metadataBase`, sin OG image real |

**El dashboard completo es ficción visual.** Un evaluador que abra DevTools ve que las cifras no vienen de ningún lado.

### 4.2 Validaciones ausentes

| Validación | Estado actual | Riesgo |
|---|---|---|
| Número de registro contra padrón real | Solo regex `^\d+$` y `length >= 6` (`ReportForm.tsx:73-79`) | Cualquier número de 6 dígitos pasa. No hay verificación de que el estudiante exista. |
| Rol del usuario | `userType` es un `<select>` decorativo (`useReportForm.ts:5-10`) | El cliente **elige** si es admin. No hay autenticación ni autorización. |
| Coordenadas dentro del campus | Ninguna | Se confía ciegamente en el GPS del cliente (spoofeable desde DevTools) |
| Tipo y tamaño de archivo en servidor | Ninguna (no hay servidor) | Sin límite de tamaño ni verificación MIME |
| Rate limiting | Ninguno | Un script puede enviar miles de reportes |
| Longitud de `description` | Ninguna | Texto arbitrario, posible XSS almacenado si se renderiza sin escapar |
| Duplicados | Ninguno | El mismo usuario puede reportar 50 veces el mismo punto |

### 4.3 Bugs concretos

```ts
// useReportForm.ts:63  y  ReportForm.tsx:94
if (!location.lat || !location.lon) { ... }
```
**Latitud o longitud exactamente `0` se tratan como ausentes** (0 es *falsy*). Poco probable en Santa Cruz, pero el patrón es incorrecto: debe ser `location.lat === null`.

```ts
// useReportForm.ts:99-101
} catch (err) {
  const errorMsg = 'Error al enviar el reporte. Intenta nuevamente.'
  return { success: false, error: errorMsg }
}
```
**El error original se descarta.** `err` se captura y se ignora por completo. Esto es lo que ocultó el placeholder durante todo el desarrollo.

Adicionalmente: `Card.tsx`, `GlassCard.tsx` y `hooks/useScrollReveal.ts` están **vacíos (0 bytes)** y nadie los importa — deuda residual de un refactor a medias.

### 4.4 Rendimiento

| Problema | Evidencia | Impacto |
|---|---|---|
| Toda la app es client-side | `page.tsx:1` `'use client'` | Sin RSC, sin streaming, TTI alto en 3G |
| `<img>` en vez de `next/image` | `Hero.tsx:53`, `ReportForm.tsx:308` | Sin optimización, sin `width`/`height` → CLS |
| Imagen de hero externa a resolución completa | `Hero.tsx:54` | Descarga de un asset de tamaño desconocido, sin control |
| Google Fonts por `<link>` bloqueante | `layout.tsx:28-31` | Render-blocking; además carga **Inter** (nunca usada) y **Montserrat** (usada). `next/font` lo resolvería con self-hosting |
| Foto a resolución nativa × calidad 0.9 | `permissionService.ts:44-53` | 3–8 MB por reporte en red móvil boliviana |
| `framer-motion` en el bundle inicial | `Hero.tsx:5`, `ScrollReveal.tsx` | ~50 KB gzip para animaciones que CSS resolvería |
| 5 `console.log` en producción | `useCamera.ts:25,43,65,76,89` | Ruido y filtración de detalles internos |
| `useEffect` de IntersectionObserver global | `page.tsx:19-33` | Re-query del DOM en cada mount; `ScrollReveal` ya hace lo mismo por componente → doble sistema |

### 4.5 Seguridad

1. **Sin autenticación en un flujo que captura PII.** El número de registro estudiantil es dato personal. Se envía y (en el diseño previsto) se almacenaría sin identificar al emisor ni verificar su consentimiento.
2. **Autorización inexistente.** `userType` lo elige el usuario. Cualquiera se declara "Administrativo".
3. **Coordenadas no verificables.** Sin geofencing, un reporte puede declarar coordenadas en otro continente.
4. **`next.config.ts` vacío.** Sin `headers()` de seguridad: no hay CSP, `X-Frame-Options`, `Referrer-Policy` ni `Strict-Transport-Security`.
5. **Dependencia obsoleta.** `@supabase/auth-helpers-nextjs` está deprecada; migrar a `@supabase/ssr`.
6. **Hotlink a Google.** `Hero.tsx:54` filtra a un tercero cada visita de cada estudiante.
7. **Sin honeypot ni captcha.** Superficie de spam trivial.
8. **EXIF sin política.** La foto conserva metadatos del dispositivo (modelo, orientación, a veces GPS duplicado).

---

## 5. Plan de refactorización por fases

### Visión de arquitectura objetivo

```
Navegador (Next.js App Router, RSC)
   │  foto comprimida ≤ 300 KB
   ▼
Route Handler  POST /api/reports        ← validación server-side + rate limit
   │
   ├──► Supabase Storage  bucket "reports"    (1 GB free)
   └──► Postgres + PostGIS
          faculties · zones · profiles · reports · report_status_history
```

Costo objetivo: **$0/mes** sobre Vercel Hobby + Supabase Free.

> **Advertencias de free tier verificadas en documentación de Supabase:**
> - 500 MB de base de datos, 1 GB de file storage, 50.000 MAU, 2 proyectos activos.
> - **Los proyectos Free se pausan tras 1 semana de inactividad.** Un campus en vacaciones = proyecto pausado. Requiere keep-alive programado (fase 6).
> - Vercel Functions: cuerpo máximo **4.5 MB** por defecto; `413 FUNCTION_PAYLOAD_TOO_LARGE` por encima.
> - Los límites de Vercel Hobby para cron jobs deben confirmarse en la plataforma antes de diseñar el keep-alive.

---

### Fase 0 — Contención: restaurar producción (1–2 días)

Objetivo: que un reporte deje de perderse.

1. Crear `src/app/api/reports/route.ts` con `POST` usando `request.formData()` (patrón documentado de Route Handlers).
2. Reemplazar `reportService.ts:34` por `fetch('/api/reports')` — ruta relativa, misma origin, CORS desaparece por diseño.
3. Añadir `.env.example` con las claves necesarias y documentar en `README.md`.
4. Propagar el error real: `useReportForm.ts:99-101` debe dejar pasar `err.message`.
5. Eliminar la validación muerta `validateForm()` (`useReportForm.ts:46-68`) y conservar una sola fuente de verdad.
6. Corregir `!location.lat` → `location.lat === null` en ambos sitios.
7. Borrar `Card.tsx`, `GlassCard.tsx`, `hooks/useScrollReveal.ts` (vacíos) y los 5 `console.log`.

**Criterio de aceptación:** un envío desde móvil real devuelve `200` y el registro queda consultable.

---

### Fase 1 — Persistencia real a costo $0 (3–5 días)

1. Proyecto Supabase Free. Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (solo servidor).
2. Esquema mínimo:

```sql
create table faculties (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,        -- 'FICCT', 'FCEE', 'MEDICINA'
  name text not null,
  brand_color text not null
);

create table zones (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid references faculties(id) on delete cascade,
  name text not null,               -- 'Módulo 236 — Aula 3'
  module_code text,
  boundary geography(Polygon, 4326) -- geocerca real, ver Fase 3
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id),
  register_number text,
  incident_type text not null,
  description text check (char_length(description) <= 500),
  location geography(Point, 4326) not null,
  zone_id uuid references zones(id),
  photo_path text not null,
  status text not null default 'pending',
  created_at timestamptz default now()
);
```

3. Bucket `reports` en Storage, **privado**, con política por rol: escritura para autenticados, lectura para brigada/admin.
4. RLS en todas las tablas. Sin `service_role` en el cliente jamás.
5. El Route Handler sube la imagen con `service_role` y guarda **solo el path** en `reports.photo_path`, nunca la URL pública.
6. Estrategia de retención: un job mensual purga fotos con `status = 'resolved'` de más de 90 días. Con 300 KB × 500 reportes/mes ≈ 150 MB/mes, el 1 GB gratuito se agota en ~6 meses sin purga.

> Este es el punto donde el detalle importa: si se guardan fotos a 3–8 MB, **1 GB se llena en menos de una semana** y el proyecto Free se bloquea. La Fase 4 no es cosmética; es lo que hace viable el $0.

---

### Fase 2 — Identidad y roles UAGRM (1–2 semanas)

**Modelo de roles** (enum en Postgres + claim en JWT):

| Rol | Alcance | Puede |
|---|---|---|
| `student` | Su propia facultad | Crear reportes, ver solo los suyos |
| `brigade` | Zonas asignadas | Ver reportes de su zona, cambiar estado, marcar resuelto con foto |
| `faculty_admin` | Su facultad | Todo lo de brigada + asignar brigadas + métricas de su facultad |
| `super_admin` | Global | Gestión de facultades, zonas y padrón |

**Validación de registro estudiantil** — dos capas:

1. **Formato:** regex `^[0-9]{9}$`.
   ⚠️ *Suposición a verificar:* el formato exacto de 9 dígitos debe confirmarse contra el padrón oficial de la UAGRM antes de fijarlo. No inventar la regla: obtener una muestra real de registros vigentes y derivar el patrón (prefijo de año de ingreso, longitud, dígito verificador si existe).
2. **Existencia:** tabla `student_directory (register_number, full_name, faculty_id, is_active)` importada desde el padrón oficial. El Route Handler valida que el registro exista y esté activo. **Esta es la validación real**; el regex solo filtra ruido.

**Vinculación:** al registrarse, el estudiante ingresa su registro + correo institucional. Si ambos coinciden con `student_directory`, se le asigna automáticamente su `faculty_id`. La facultad **nunca** la elige el usuario.

**Corrección de seguridad clave:** eliminar el `<select>` de `userType` (`ReportForm.tsx:203-221`). El rol viene del JWT, no del formulario. Un estudiante no puede declararse brigada porque el servidor lo ignora.

**Privacidad:** `register_number` deja de ser visible públicamente. Las políticas RLS lo restringen al propio estudiante y a los administradores de su facultad.

---

### Fase 3 — Zonificación real del campus (1–2 semanas)

**Modelo:**

- `faculties` — catálogo institucional (código, nombre, color de marca).
  ⚠️ *A verificar:* la lista completa y oficial de facultades de la UAGRM debe tomarse del directorio institucional vigente, incluidas las facultades integrales (Norte, Chaco, etc.). No hardcodear una lista aproximada.
- `zones` — Módulo/edificio/piso con polígono PostGIS. Ejemplo de granularidad: `Módulo 236 · Piso 2 · Ala Este`.
- `zone_assignments` — brigada ↔ zona, con turno.

**Geofencing (3 niveles, degradación elegante):**

1. **Polígono (ideal):** `ST_Contains(zones.boundary, report.location)`. Preciso y confiable.
2. **Centroide + radio:** si el polígono es impreciso, asignar la zona cuyo centroide esté a menos de N metros.
3. **Sin coincidencia:** guardar el reporte con `zone_id = null` y estado `needs_triage` para revisión manual. **Nunca rechazar el reporte** — es mejor un reporte huérfano que un estudiante frustrado.

**Levantamiento de datos** (el trabajo real, no el código):
- Recorrido físico por módulos con GPS, registrando esquinas de cada edificio.
- Alternativa de bajo costo: dibujar los polígonos sobre una imagen satelital en QGIS y exportar a GeoJSON.
- Cargar como `geography(Polygon, 4326)`.

**Autocompletado en el formulario:** tras capturar GPS, el cliente muestra *"Estás en: Módulo 236 — Facultad de Ingeniería"* y permite corregir manualmente si el geofence falló. Esto convierte el dato crudo de lat/lon en información accionable para la brigada, que es lo que realmente necesita para llegar.

**Anti-spoofing:** el servidor **recalcula** la zona a partir de las coordenadas recibidas con `ST_Contains`. La zona que declare el cliente se ignora. Un estudiante con DevTools puede falsear lat/lon, pero no puede falsear el polígono del servidor.

**Corrección del dashboard:** `RadarDashboard.tsx` deja de ser ficción. Reemplazar `radarPoints` hardcodeados por un `SELECT` real de `zones` con conteo de reportes abiertos, renderizado sobre un SVG del campus con la posición de cada zona.

---

### Fase 4 — Compresión de fotos en cliente (2–3 días)

**Estado actual:** `capturePhoto()` dibuja a resolución nativa y exporta a JPEG 0.9 (`permissionService.ts:44-53`). Sin redimensión.

**Pipeline objetivo:**

```
frame de cámara
  → corregir orientación EXIF
  → redimensionar a max 1600 px lado largo (mantener aspect ratio)
  → JPEG quality 0.72
  → si > 350 KB: reintentar a quality 0.6
  → si > 350 KB: reintentar a max 1280 px, quality 0.6
  → strip de metadatos EXIF
  → File listo para FormData
```

**Implementación:**

- `createImageBitmap(blob, { imageOrientation: 'from-image' })` para orientación correcta y decodificación fuera del hilo principal.
- Redibujar en `OffscreenCanvas` (con fallback a `<canvas>`).
- Usar `toBlob(cb, 'image/jpeg', q)` — ya se usa, solo falta controlar dimensiones y calidad.
- **Mostrar el peso antes de enviar:** *"Foto lista · 284 KB"*. Transparencia y confianza.
- Guard duro de UX: si tras 3 pasadas sigue > 2 MB, avisar y ofrecer reintentar la captura en vez de enviar algo que el servidor rechazará.

**Impacto medido esperado:** de 3–8 MB a **150–350 KB** → 10–20× menos transferencia. Con 500 reportes/mes eso es ~150 MB de storage en vez de ~3 GB.

**Beneficios en cadena:**
- Entra cómodo bajo el límite de 4.5 MB de Vercel → se elimina el `413`.
- Sube en segundos en red móvil 3G/4G boliviana.
- Reduce el consumo de datos del estudiante (que paga su plan).
- El 1 GB gratuito de Supabase dura meses, no días.
- Subida más rápida libera al servidor: menos tiempo de función = menos CPU = menos riesgo de límites.

**Validación server-side obligatoria:** el Route Handler debe verificar `file.size <= 3_500_000` y `file.type.startsWith('image/')` **antes** de subir. La compresión en cliente es una optimización de UX, **no** un control de seguridad: cualquier cliente puede saltársela.

---

### Fase 5 — Rediseño de interfaz con identidad UAGRM (2–3 semanas)

**Diagnóstico del estilo actual:** azul institucional `#003399` + rojo `#e31e24` sobre blanco, con glassmorphism, radar animado, blobs con `blur(80px)` y "Terminal Operativo". Es el vocabulario visual de una startup SaaS genérica, no de una universidad pública boliviana. El radar y las métricas inventadas además transmiten una sofisticación que el producto no tiene — y eso se nota.

**Dirección propuesta — "Campus Vivo":**

| Token | Actual | Propuesto | Razón |
|---|---|---|---|
| Primario | `#003399` (azul corporativo) | Verde profundo (`#1B4332`–`#2D6A4F`) | Sostenibilidad, no corporativo |
| Secundario | `#e31e24` (rojo) | Ámbar cálido (`#E9A23B`) | Acento, no alarma |
| Neutros | `#f7f9fb` frío | Arena / hueso (`#FAF7F2`) | Calidez, papel, campus |
| Superficie oscura | `#0a1229` azul noche | Verde tinta (`#0F1E17`) | Coherencia |
| Tipografía display | Montserrat | Una display con carácter + una de texto | Jerarquía real |

**Principios:**
1. **Quitar el radar falso.** Reemplazar por un mapa real del campus (SVG con zonas) o por un estado simple y honesto.
2. **Verde como sistema, no decoración.** Derivar de la paleta oficial UAGRM y llevarla a una lectura contemporánea: verde profundo + neutros cálidos + un acento. Evitar el "verde institucional plano" y el "azul tech genérico" por igual.
3. **Jerarquía por tipografía y espacio, no por efectos.** Menos `backdrop-filter`, menos blobs; más ritmo vertical y contraste.
4. **Formulario como protagonista.** Hoy compite con 5 secciones decorativas. En la versión UAGRM el reporte debería estar above the fold o a un clic.
5. **Mobile-first real.** El 90% de los reportes vendrán de un celular de pie en un pasillo. Diseñar para una mano y para el sol: alto contraste, targets de 44 px, cero texto gris claro.
6. **Accesibilidad.** `label` con `htmlFor`, `aria-invalid`, foco visible, contraste AA. Hoy `ReportForm` usa `<label>` sin `htmlFor` y sin `id` en los inputs.

**Correcciones técnicas del rediseño:**
- Migrar a `next/font` (self-hosted) y eliminar el `<link>` de `layout.tsx:28-31` → elimina una petición bloqueante y una dependencia externa.
- Eliminar `Inter` (nunca se usa) de la carga de fuentes.
- Reemplazar los `<img>` por `next/image` donde aplique.
- Convertir `page.tsx` a Server Component: mover `'use client'` hacia las hojas (ReportForm, framer-motion) en lugar de la raíz.

---

### Fase 6 — Operación, observabilidad y endurecimiento (1 semana)

1. **Keep-alive de Supabase.** Los Free se pausan tras 7 días inactivos (`SELECT 1` programado). Confirmar los límites de cron de Vercel Hobby antes de elegir entre Vercel Cron o GitHub Actions.
2. **Headers de seguridad** en `next.config.ts`: CSP, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`.
3. **Rate limiting** en `POST /api/reports`: por IP y por `reporter_id` (ej. 5/hora). Imprescindible sin captcha.
4. **Reemplazar `console.log`** por logging estructurado con `reportId` y `userId` en el servidor.
5. **Métricas reales:** reportes/día, tiempo medio de resolución, zona más saturada. Lo que sustituye honestamente al dashboard ficticio.
6. **Migrar dependencias:** `@supabase/auth-helpers-nextjs` → `@supabase/ssr`; eliminar `react-select` si no se adopta.
7. **Tests:** hoy no existe ningún framework. Mínimo: Vitest para `validateAllFields`, compresión de imagen y cálculo de zona; Playwright para un E2E de captura → envío → confirmación.

---

### Resumen de fases

| Fase | Entregable | Duración | Bloqueante |
|---|---|---|---|
| 0 | Producción funciona | 1–2 días | **Sí** |
| 1 | Datos persisten ($0) | 3–5 días | Sí |
| 2 | Roles y padrón validado | 1–2 sem | Depende de padrón oficial |
| 3 | Geofencing real | 1–2 sem | Depende de levantamiento GPS |
| 4 | Fotos ≤ 350 KB | 2–3 días | Sí (por límite 4.5 MB) |
| 5 | Identidad UAGRM propia | 2–3 sem | No |
| 6 | Operación sostenible | 1 sem | No |

**Dependencias externas a gestionar desde el día 1** (no son código y suelen ser el cuello de botella real):
- Acceso al padrón estudiantil oficial.
- Lista oficial de facultades y módulos.
- Autorización institucional para el relevamiento GPS del campus.

---

## 6. Fase 0 — Ejecución y decisiones

### 6.1 Decisiones que reemplazan las suposiciones de §5

| Suposición original (§5) | Decisión final |
|---|---|
| Validar el registro contra el padrón oficial | **No se depende del padrón.** Formato `/^\d{9}$/` en una única función compartida entre cliente y servidor. |
| La compresión era "requisito bloqueante" a definir | **Implementada.** Canvas, lado mayor 1280 px, objetivo < 250 KB, WebP con fallback a JPEG. |
| Coordenadas con `!location.lat` | **Corregido.** Comprobación explícita `null`/`undefined` + rango geográfico válido. |
| Keep-alive a definir | **Implementado.** `/api/health` + GitHub Actions cada 5 días. |
| `.env.example` como entregable | **Bloqueado por permisos del entorno** (regla sobre rutas `.env*`). Las variables quedan documentadas en §6.4. |

### 6.2 Archivos creados, modificados y eliminados

**Creados**

| Archivo | Rol |
|---|---|
| `src/modules/report/lib/validators.ts` | Validador único compartido cliente/servidor. Sin React ni DOM. |
| `src/modules/report/lib/catalogs.ts` | Catálogos de vínculo e incidente + whitelists para el servidor. |
| `src/modules/report/lib/compressImage.ts` | Pipeline de compresión en navegador. |
| `src/modules/report/lib/supabaseAdmin.ts` | Cliente service-role, solo servidor, con guard runtime. |
| `src/app/api/reports/route.ts` | Intake: validación server-side + persistencia. |
| `src/app/api/health/route.ts` | Liveness + actividad de base para el keep-alive. |
| `.github/workflows/supabase-keepalive.yml` | Cron cada 5 días contra `/api/health`. |

**Modificados**

| Archivo | Cambio |
|---|---|
| `src/modules/report/services/reportService.ts` | URL relativa `/api/reports`; `ReportSubmissionError` propaga código, status y errores por campo. |
| `src/modules/report/services/permissionService.ts` | Corregido el Promise que nunca resolvía; timeout de geolocalización y de arranque de cámara; mensajes de error por tipo. |
| `src/modules/report/hooks/useCamera.ts` | Compresión integrada, `photoMeta`, `isCompressing`, eliminados los `console.log`. |
| `src/modules/report/hooks/usePermissionFlow.ts` | Expone `photoMeta` e `isCompressing`. |
| `src/modules/report/hooks/useReportForm.ts` | Eliminado `validateForm` duplicado; usa el validador compartido y propaga el error real. |
| `src/modules/report/components/ReportForm.tsx` | Eliminado `validateAllFields` local; `maxLength` en registro y observaciones; indicador de peso de la foto. |
| `src/modules/report/components/LocationBadge.tsx` | Comprobación explícita de coordenadas (el `!lat` ocultaba el valor `0`). |
| `src/app/layout.tsx` | `viewport` movido a su export propio (Next 16 lo exige; eliminaba un warning en cada build). |

**Eliminados** — `src/app/components/ui/Card.tsx`, `src/app/components/ui/GlassCard.tsx`, `src/hooks/useScrollReveal.ts` (los tres de 0 bytes y sin importadores).

### 6.3 Verificación ejecutada

| Comando | Resultado |
|---|---|
| `npm install --no-audit --no-fund` | 419 paquetes en 3 min. Único aviso: `@supabase/auth-helpers-nextjs` deprecado (confirma §4.5). |
| `npx tsc --noEmit` | **exit 0**, sin errores. |
| `npm run build` | **exit 0**. Rutas: `/` (estática), `/_not-found`, `ƒ /api/health`, `ƒ /api/reports`. |

**Smoke test en runtime** (`next start` en el puerto 3100, sin Supabase configurado):

| Caso | Esperado | Observado |
|---|---|---|
| `GET /api/health` | 503, `not_configured` | ✅ 503 `{"database":"not_configured"}` |
| `POST` formulario vacío | 422 con los 5 campos | ✅ 422, los 5 errores indexados |
| `POST` registro `12345` | 422 | ✅ 422 `"debe tener exactamente 9 dígitos"` |
| `POST` válido sin Supabase | 503 | ✅ 503 `PERSISTENCE_NOT_CONFIGURED` |
| `POST` imagen de 3 MB | 413 | ✅ 413 `"supera el máximo de 2 MB"` |
| `POST` archivo `text/plain` | 415 | ✅ 415 `UNSUPPORTED_MEDIA_TYPE` |

### 6.4 Variables de entorno para Vercel

Cargar en **Project Settings → Environment Variables**. Marcar las tres primeras como *Sensitive*.

| Variable | Entornos | Obligatoria | Para qué |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview, Development | **Sí** | URL del proyecto (`https://<ref>.supabase.co`). La usan el Route Handler y `/api/health`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview, Development | **Sí** | Clave pública. Solo la usa `/api/health` para generar actividad. |
| `SUPABASE_SERVICE_ROLE_KEY` | Production (y Preview si probás ahí) | **Sí** | Escritura en Storage y en la tabla. **Bypassa RLS: nunca en el cliente, nunca con prefijo `NEXT_PUBLIC_`.** |
| `SUPABASE_REPORTS_BUCKET` | cualquiera | No | Bucket de fotos. Default `reports`. |
| `SUPABASE_REPORTS_TABLE` | cualquiera | No | Tabla de reportes. Default `reports`. |
| `SUPABASE_HEALTH_TABLE` | cualquiera | No | Tabla que consulta el keep-alive. Default `reports`. |

`supabaseAdmin.ts` también acepta los alias `SUPABASE_URL` y `SUPABASE_ANON_KEY`, pero con las tres `NEXT_PUBLIC_*`/service-role de arriba alcanza.

**Fuera de Vercel:** el workflow necesita la *repository variable* `APP_URL` en GitHub (`Settings → Secrets and variables → Actions → Variables`), por ejemplo `https://campus-limpio-uagrm.vercel.app`. No es un secreto y no va en Vercel.

> **Importante:** mientras Supabase no esté configurado, `/api/health` responde **503** a propósito y el workflow de keep-alive va a fallar. Es intencional: un keep-alive que no puede despertar la base no debe reportar verde.

### 6.5 Contrato de datos que debe crear la Fase 1

La ruta ya escribe contra este contrato; sin él, el `POST` devolverá `502 DATABASE_FAILED`.

- Bucket `reports` (privado), con política de escritura para `service_role`.
- Tabla `reports` con: `id uuid pk`, `user_type text`, `register_number text`, `incident_type text`, `description text null`, `latitude double precision`, `longitude double precision`, `photo_path text`, `photo_mime_type text`, `photo_size_bytes int`, `status text default 'pending'`, `created_at timestamptz default now()`.
- RLS activo con lectura restringida por rol (Fase 2).

### 6.6 Fase 1 — Persistencia en Supabase (entregable y checklist)

Esquema versionado en `supabase/schema.sql` (idempotente): tabla `public.reports` con el contrato de §6.5 y `CHECK` alineados a `catalogs.ts`, `validators.ts` y `compressImage.ts`; bucket privado `reports` de 2 MiB (`image/jpeg`, `image/png`, `image/webp`) solo para `service_role`; RLS activo sin políticas para `anon`/`authenticated` hasta la Fase 2.

**Verificación local**

- [ ] Crear un proyecto Supabase Free y ejecutar `supabase/schema.sql` completo en **SQL Editor**.
- [ ] Crear `.env.local` (no se versiona) con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. La service-role key va **sin** prefijo `NEXT_PUBLIC_`.
- [ ] `npm run build && npm run start` y `curl -i http://localhost:3000/api/health` → `200` con `"database":"ok"`.
- [ ] Enviar un `POST` multipart válido a `/api/reports` (registro de 9 dígitos + imagen) → `201` con `reportId` y `photoPath`.
- [ ] Confirmar en Supabase la fila en `public.reports` con `status = 'pending'` y el objeto en `<YYYY-MM>/<reportId>.<ext>` dentro del bucket privado `reports`, sin URL pública.
- [ ] Comprobar que `git status` no muestra `.env.local` ni `.atl/`.

**Despliegue en Vercel**

- [ ] Cargar las variables de §6.4 en **Project Settings → Environment Variables** (Production, Preview, Development) y marcar las sensibles como *Sensitive*.
- [ ] Tras el deploy, verificar que `SUPABASE_SERVICE_ROLE_KEY` no aparece en el bundle cliente y que `GET https://<app>.vercel.app/api/health` responde `200` con `"database":"ok"`.
- [ ] Enviar un reporte desde un móvil real (cámara + GPS) y confirmar la fila y el objeto con el mismo `reportId`.
- [ ] Configurar la *repository variable* `APP_URL` en GitHub Actions (§6.4) y ejecutar manualmente `supabase-keepalive.yml`: debe terminar en verde con `200`.

### 6.7 Notas y deudas que quedan abiertas

1. **`.gitignore` línea 34 (`.env*`) también ignora `.env.example`.** Verificado con `git check-ignore`. Si se quiere versionar la plantilla, hay que agregar `!.env.example`.
2. **El warning de lockfiles en el build es del entorno**, no del repo: existe `/home/noxy/package-lock.json` fuera del proyecto. En Vercel no aparece.
3. **No hay framework de tests.** La verificación fue typecheck + build + smoke test manual de los 6 casos. Sigue pendiente Vitest para `validators.ts` y `compressImage.ts`.
4. **Rate limiting sigue sin implementarse.** El `POST /api/reports` es público y sin autenticación hasta la Fase 2.
5. **`SUPABASE_SERVICE_ROLE_KEY` en Preview** comparte proyecto y datos de producción. Si se habilitan previews, usar un proyecto Supabase separado.

---

## 7. Fase 2 — Panel de administración con Google OAuth (entregable y checklist)

### 7.1 Qué se implementó

| Pieza | Archivos |
|---|---|
| Esquema | `supabase/schema.sql`: `ticket_code` (`UAGRM-XXXX`, generado por trigger), `campus_zone`, `faculty_code`, `resolution_note`, `resolved_at`; tabla `admin_users`; catálogo `faculties` (seed **provisional**, verificar en Fase 3); RLS por facultad; RPC `admin_report_stats`. |
| Autenticación | `src/proxy.ts` (Next 16, refresco de sesión + corte de anónimos), `src/app/login`, `src/app/auth/{callback,signout}`, `getAdminSession()` server-side contra `admin_users`. |
| API | `GET /api/admin/reports` (filtros + KPIs), `PATCH /api/admin/reports/[id]` (estado/nota/zona/facultad por rol), `GET /api/admin/reports/[id]/photo` (Signed URL de 60 s), `GET/POST/PATCH /api/admin/users` (solo `superadmin`). |
| UI | `/admin` con pestañas adaptadas al rol: Resumen (KPIs reales + desglose + CSV), Reportes (filtros, paginación, evidencia firmada, flujo de estados), Accesos (solo `superadmin`). Responsive: tabla en escritorio, tarjetas en móvil. |

Reglas de rol: cualquier rol hace triage (`in_review` / `needs_triage`); solo `autoridad` y `superadmin` resuelven o rechazan y deben registrar nota; solo `superadmin` gestiona accesos y puede asignar cualquier facultad; una `autoridad` con facultad solo asigna la propia; un `operador` no reasigna. Siempre debe quedar al menos un `superadmin` activo (guard `LAST_SUPERADMIN`). El bucket `reports` sigue privado: la foto solo se entrega como URL firmada de 60 segundos tras validar sesión y alcance.

### 7.2 Configuración de Google OAuth en Supabase

1. **Google Cloud Console** (`https://console.cloud.google.com`):
   - Crear un proyecto (o reutilizar uno) y configurar la pantalla de consentimiento OAuth (tipo *External*; en pruebas alcanza con agregar los correos como *Test users*).
   - **Credentials → Create credentials → OAuth client ID → Web application**.
   - En *Authorized redirect URIs* agregar exactamente: `https://<project-ref>.supabase.co/auth/v1/callback` (el `<project-ref>` sale de la URL del proyecto Supabase).
   - Guardar el **Client ID** y el **Client Secret**.
2. **Supabase Dashboard → Authentication → Sign In / Providers → Google**: habilitarlo y pegar Client ID y Client Secret.
3. **Authentication → URL Configuration**:
   - *Site URL*: la URL pública de la app (por ejemplo `https://campus-limpio-uagrm.vercel.app`).
   - *Redirect URLs*: agregar `https://<dominio-de-la-app>/auth/callback` y, para desarrollo, `http://localhost:3000/auth/callback`.
4. **Esquema**: ejecutar `supabase/schema.sql` completo en el **SQL Editor** (es idempotente; incluye todo lo de Fase 1 y Fase 2).
5. **Primer `superadmin`**: iniciar sesión una vez con Google (crea el usuario en `auth.users`) y luego ejecutar en el SQL Editor, reemplazando correo y nombre:

   ```sql
   insert into public.admin_users (email, full_name, role, faculty_scope)
   values ('tu.correo@gmail.com', 'Nombre Apellido', 'superadmin', 'ALL')
   on conflict (email) do update
     set role = 'superadmin', is_active = true;
   ```

   Sin esta fila el login funciona pero `/admin` responde "correo no autorizado" (el acceso lo decide la tabla, no Google).
6. **Variables de entorno**: no hay variables nuevas. Se usan las mismas de §6.4; `SUPABASE_SERVICE_ROLE_KEY` es obligatoria porque el panel valida `admin_users` y firma las fotos desde el servidor.
7. **Uso**: entrar a `/login` → "Iniciar sesión con Google" → si el correo está activo en `admin_users`, redirige a `/admin`; si no, vuelve a `/login` con el motivo (`unauthorized`, `inactive`, `config`).

### 7.3 Checklist de verificación en un proyecto Supabase real

- [ ] `supabase/schema.sql` corre dos veces seguidas sin errores y sin duplicar datos.
- [ ] Login con un correo autorizado llega a `/admin`; un correo no listado ve el mensaje claro de "no autorizado".
- [ ] Sin sesión, `GET /admin` redirige a `/login` y `GET /api/admin/reports` responde `401`.
- [ ] La pestaña Reportes muestra la evidencia con una URL firmada que expira en 60 segundos (recargar la consola de red y comprobar que el bucket no es público).
- [ ] `PATCH` de estado respeta las transiciones y exige nota al resolver/rechazar; un `operador` recibe `403 FORBIDDEN`.
- [ ] Una `autoridad` con `faculty_scope` solo ve y modifica su facultad; los reportes sin facultad solo los ve un alcance global.
- [ ] Solo `superadmin` ve la pestaña Accesos; intentar degradar/desactivar al último `superadmin` devuelve `409 LAST_SUPERADMIN`.
- [ ] Exportar CSV abre correctamente en Excel/LibreOffice (incluye BOM UTF-8).

**Verificación ejecutada en este repo (sin proyecto Supabase real):**

- `npx tsc --noEmit` y `npm run build` en verde con las rutas `/admin` y `/api/admin/**` dinámicas.
- `supabase/schema.sql` aplicado dos veces sobre Postgres 17 real (contenedor Docker con stubs de `auth.jwt()` y roles de Supabase): idempotente, con pruebas de ticket único, `resolved_at`, constraints, KPIs y la matriz completa de RLS por rol.
- API: 46 comprobaciones E2E contra `next start` + mock del wire-protocol de Supabase (Auth, PostgREST, RPC y Storage) — gates de sesión, alcance por facultad, paginación, búsqueda saneada, reglas de rol/transición, foto firmada y CRUD de accesos con `LAST_SUPERADMIN`.
- UI: 19 comprobaciones en Chromium real (Playwright) para superadmin, autoridad FICCT y operador en viewport móvil: KPIs, desgloses, bandeja, evidencia `<img>`, PATCH de estado, alta de acceso, pestañas por rol y layout responsive.
- El flujo completo de Google (consentimiento, intercambio PKCE y rechazo de correo no autorizado) es la única pieza que requiere el proyecto Supabase real: cubierto por el checklist anterior.

---

## Conclusión

El proyecto **no falla por un bug sutil**: falla porque el punto de integración con el backend nunca se implementó. `reportService.ts:34` apunta a un dominio de ejemplo y el `catch` lo esconde tras un mensaje genérico.

Lo anterior es una buena noticia: el 80% del trabajo bien hecho ya está (módulo `report` con separación de responsabilidades, captura de cámara, flujo de permisos, tokens de diseño). Lo que falta es lo que no se ve en una demo: persistencia, identidad y validación. Y sobre todo, la compresión de fotos, que es la diferencia entre operar gratis y romper el límite de Vercel en el primer día de uso real.

**Estado de la verificación:** la sección §1–§5 es auditoría estática sobre el commit `083addb`. La Fase 0 ya se implementó y se verificó ejecutando `npm install`, `npx tsc --noEmit`, `npm run build` y un smoke test de los 6 casos del intake (§6.3). Lo que sigue sin verificarse en runtime es el camino feliz de persistencia: requiere el esquema de Supabase de §6.5, que es trabajo de la Fase 1.

**Actualización Fase 2:** el panel administrativo con Google OAuth ya está implementado. Su contrato, la configuración de Google/Supabase y el checklist de aceptación están en §7; la verificación local cubre typecheck, build, esquema SQL real, API E2E y navegador. La única pieza pendiente es la prueba manual del flujo Google completo en un proyecto Supabase con el proveedor habilitado.
