# Fase 2 — Panel de Administración con Gmail + zonificación UAGRM

Branch: `feat/mejoras-uagrm` · Delivery: `single-pr` (work-unit commits, no push) · Runner: `npm run build` + `npx tsc --noEmit` (no test framework yet)

## Specs

### S1 — Esquema Supabase idempotente
Extender `supabase/schema.sql` de forma idempotente:
- Columnas opcionales en `public.reports`: `ticket_code` (único legible, ej. `UAGRM-XXXX`), `campus_zone` / `faculty_code`, `resolution_note` y `resolved_at`.
- Tabla `public.admin_users` (`id`, `email` único en minúsculas, `full_name`, `role` in ('superadmin','autoridad','operador'), `faculty_scope` nullable para filtrar por facultad o 'ALL' para toda la UAGRM, `is_active` boolean, `created_at`) con RLS estricto.
- Políticas RLS coherentes y documentación del `INSERT` inicial del primer `superadmin`.

### S2 — Autenticación Supabase Auth (Google OAuth)
- `@supabase/ssr` en Next.js App Router.
- Pantalla `/login` minimalista con botón "Iniciar sesión con Google" y mensaje claro si el correo no está autorizado en `admin_users`.
- Middleware (Next 16 `proxy.ts`) + verificación en servidor para proteger `/admin` y todas las rutas `/api/admin/**`.

### S3 — Endpoints `/api/admin/`
- `GET /api/admin/reports` (filtros por estado, tipo, zona/facultad, búsqueda y paginación + KPIs agregados).
- `PATCH /api/admin/reports/[id]` (actualizar estado y `resolution_note`, validado por rol).
- `GET /api/admin/reports/[id]/photo` (Signed URL temporal del bucket privado `reports`).
- `GET/POST/PATCH /api/admin/users` (exclusivo `superadmin`: agregar, cambiar rol o desactivar correos).

### S4 — UI `/admin` responsive con 3 vistas por rol
- Resumen ejecutivo (KPIs reales + desglose por facultad/módulo + botón exportar CSV).
- Bandeja de reportes (vista de evidencia fotográfica segura y flujo de estados).
- Gestión de accesos (solo `superadmin`).

### S5 — Documentación y verificación
- `AUDITORIA.md` con los pasos de configuración de Google OAuth en Supabase.
- `npm run build` verde y commits atómicos en `feat/mejoras-uagrm`.

### Scope notes (assumptions, marked as such)
- **A1**: `faculty_scope` NULL se interpreta como "toda la UAGRM" (equivalente a `'ALL'`). Se acepta `'ALL'` explícito.
- **A2**: Se agrega `public.faculties` como catálogo (no pedido explícitamente, pero sin él el desglose por facultad no puede ser real ni dejar de estar hardcodeado — §4.1 y Fase 3 de AUDITORIA.md). El seed es **provisional** y debe verificarse contra el directorio institucional.
- **A3**: `PATCH` también acepta `campus_zone`/`faculty_code` porque sin eso el desglose por facultad/módulo nunca se poblaría (el formulario público de Fase 1 no los pide).
- **A4**: `ticket_code` se genera en la base de datos con un alfabeto de 31 símbolos sin caracteres ambiguos (0/O, 1/I, U) y reintento hasta 25 colisiones, para que cualquier ruta de inserción lo obtenga.

## Tasks

| ID | Spec | Route | Status | Evidence |
|----|------|-------|--------|----------|
| T1 | S1 | inline | done | `supabase/schema.sql` aplicado 2x (idempotente) + 5 grupos de pruebas SQL en Postgres 17 real vía Docker; ver L3 |
| T2 | S2 | inline | done | `proxy.ts` + `@supabase/ssr` + `/login` + `/auth/callback` + guard `getAdminSession`; build y smoke HTTP reales; ver L4 |
| T3 | S3 | inline | done | 4 rutas `/api/admin/**` + libs; `tsc` limpio, build verde y 46 checks E2E reales contra `next start` + mock wire-protocol; ver L5 |
| T4 | S4 | inline | done | `AdminPanel` + 3 vistas (resumen con KPIs/CSV, bandeja con foto firmada y flujo de estados, accesos solo superadmin); build verde y 19 checks de navegador reales (Chromium) en 3 roles y viewport móvil; ver L6 |
| T5 | S5 | inline | done | `AUDITORIA.md` §7 (pasos Google Cloud + Supabase, variables, checklist real) y §7.3/Conclusión con la verificación; build final verde y commits atómicos; ver L7 |

## Log

### L1 — user request (verbatim)

Lee AUDITORIA.md, supabase/schema.sql, src/app/api/reports/route.ts y src/modules/report/lib/catalogs.ts.
Vamos a implementar la Fase 2 (Panel de Administración con acceso por Gmail y zonificación real UAGRM) sin romper la Fase 1:

1. Extiende `supabase/schema.sql` de forma idempotente:
   - Agrega columnas opcionales a `public.reports`: `ticket_code` (único legible, ej. UAGRM-XXXX), `campus_zone` / `faculty_code`, `resolution_note` y `resolved_at`.
   - Crea la tabla `public.admin_users` (`id`, `email` único en minúsculas, `full_name`, `role` in ('superadmin','autoridad','operador'), `faculty_scope` nullable para filtrar por facultad o 'ALL' para toda la UAGRM, `is_active` boolean, `created_at`) con RLS estricto.
   - Agrega políticas RLS coherentes y documenta el `INSERT` inicial para registrar el primer `superadmin`.
2. Implementa autenticación con Supabase Auth (Google OAuth) en Next.js App Router (`@supabase/ssr`):
   - Pantalla `/login` minimalista con botón "Iniciar sesión con Google" y mensaje claro si el correo no está autorizado en `admin_users`.
   - Middleware + verificación en servidor para proteger `/admin` y todas las rutas `/api/admin/**`.
3. Crea los endpoints en `/api/admin/`:
   - `GET /api/admin/reports` (filtros por estado, tipo, zona/facultad, búsqueda y paginación + KPIs agregados).
   - `PATCH /api/admin/reports/[id]` (actualizar estado y `resolution_note`, validado por rol).
   - `GET /api/admin/reports/[id]/photo` (genera Signed URL temporal del bucket privado `reports`).
   - `GET/POST/PATCH /api/admin/users` (exclusivo `superadmin`: agregar, cambiar rol o desactivar correos Gmail/institucionales).
4. Crea la UI funcional y responsive de `/admin` con 3 vistas adaptadas al rol:
   - Resumen ejecutivo (KPIs reales + desglose por facultad/módulo + botón exportar CSV).
   - Bandeja de reportes (vista de evidencia fotográfica segura y flujo de estados).
   - Gestión de accesos (solo `superadmin`) para dar o quitar permisos por correo.
5. Actualiza `AUDITORIA.md` con los pasos de configuración de Google OAuth en Supabase, verifica `npm run build` y haz commits atómicos en `feat/mejoras-uagrm`.

### L2 — findings from code (2026-12-16)

- Next 16.2.7: `middleware.ts` está deprecado; el runtime Node es `proxy.ts` con export `proxy` (`PROXY_FILENAME` en `next/dist/lib/constants.js:289`).
- `params` de Route Handler y `searchParams` de page son `Promise` → `await`.
- `cookies()` de `next/headers` es async.
- `@supabase/ssr` 0.10.3 instalado; `createServerClient` exige `cookies.getAll`/`setAll`; `setAll` recibe un segundo argumento `headers` con `Cache-Control: no-store` que debe propagarse.
- `@supabase/auth-helpers-nextjs` y `react-select` siguen instalados sin uso (deuda de §4.5, fuera de alcance de Fase 2).
- El `POST /api/reports` de Fase 1 se deja intacto: el trigger de `ticket_code` llena la columna sin tocar el contrato del endpoint.

### L3 — T1 evidence (2026-12-16)

- `supabase/schema.sql` aplicado dos veces seguidas sobre Postgres 17 real (contenedor Docker con stubs de `auth.jwt()`, roles `anon`/`authenticated`/`service_role` y `storage.buckets`/`storage.objects`): sin errores, segunda pasada idempotente.
- Pruebas SQL reales (`/tmp/opencode/fase2-sql/10-tests.sql`, fuera del repo):
  - T-01: los 6 reportes insertados sin `ticket_code` obtienen código único con formato `^UAGRM-[2-9A-HJ-NP-TV-Z]{4}$`.
  - T-02: `resolved_at` se deriva del estado en insert y update (pending con `resolved_at` explícito queda en NULL; volver a pending lo limpia).
  - T-03: se rechazan `ticket_code` inválido, `campus_zone` en blanco, `faculty_code` inexistente (FK), correo con mayúsculas, correo duplicado, rol inválido y `faculty_scope` en minúsculas.
  - T-04: `admin_report_stats` devuelve total 6, `byStatus` pending 4 / resolved 2, `resolvedLast7Days` 1, `avgResolutionHours` 12.0; alcance `FICCT` = 2; `NULL` = toda la UAGRM.
  - T-05: RLS real por rol: autoridad FICCT ve 2 reportes, solo su propia fila en `admin_users`, 17 facultades, `UPDATE` afecta 0 filas e `INSERT` lanza `insufficient_privilege`; superadmin ve 6; admin inactivo y desconocido ven 0; `anon` ve 0 y no puede insertar.
- Hallazgo corregido: el comentario del alfabeto decía que excluía `L`, pero el alfabeto y el CHECK sí la incluyen; ambos coherentes ahora con el comentario.
- Limitación: no hay Postgres/Supabase local ni CLI `supabase`; la verificación descrita es la máxima posible sin credenciales. La aplicación final en el proyecto Supabase se documenta en AUDITORIA.md.

### L4 — T2 evidence (2026-12-16)

- Archivos: `src/proxy.ts` (Next 16, export `proxy`), `src/modules/admin/lib/{publicEnv,supabaseServer,supabaseBrowser,auth,catalogs}.ts`, `src/modules/admin/components/LoginButton.tsx`, `src/app/login/page.tsx`, `src/app/auth/{callback,signout}/route.ts`, `src/app/admin/{layout,page}.tsx`.
- Autorización: `getAdminSession()` valida `auth.getUser()` y luego exige fila activa en `public.admin_users`; `/admin` redirige a `/login` con motivo, `/api/admin/**` responde 401/403/503. El `proxy` solo refresca sesión y corta anónimos; la decisión de rol/alcance es server-side.
- `npx tsc --noEmit` sin errores. `npm run build` verde (Next 16.2.7, `/login`, `/admin`, `/auth/*` dinámicos; proxy registrado).
- Smoke HTTP real contra `next start -p 3001` sin variables de entorno (sin Supabase):
  - `GET /admin` → 307 `/login?next=%2Fadmin`.
  - `GET /api/admin/reports` → 503 (proxy sin configuración).
  - `GET /login` → 200 y contiene "Iniciar sesión con Google".
  - `GET /auth/callback` sin `code` → 307 `/login?error=callback`.
  - `GET /auth/signout` → 405; `POST` → 303 `/login`.
- Limitación: el flujo real de Google (consentimiento, intercambio PKCE y rechazo de correo no autorizado) requiere un proyecto Supabase con Google habilitado; se documenta el paso a paso en AUDITORIA.md (T5) y queda como prueba manual pendiente.

### L5 — T3 evidence (2026-12-16)

- Archivos: `src/app/api/admin/reports/route.ts`, `src/app/api/admin/reports/[id]/route.ts`, `src/app/api/admin/reports/[id]/photo/route.ts`, `src/app/api/admin/users/route.ts`; libs `src/modules/admin/lib/{validation,api,reports,scope}.ts` y ajuste de `auth.ts`.
- `npx tsc --noEmit` sin errores. `npm run build` verde; las 4 rutas admin aparecen en el manifiesto (dinámicas).
- 20 aserciones de lógica compilada (`/tmp/opencode/admin-lib/tests.js`, fuera del repo): sanitización de búsqueda, paginación, validadores, transiciones y reglas de rol.
- E2E real: mock Node del wire-protocol de Supabase (Auth `/auth/v1/user`, PostgREST con `or/ilike`, count exacto, RPC de KPIs, Storage sign) en `:54321` + `npx next start -p 3001` con env. `node /tmp/opencode/api-tests.js` → **46/46 checks**:
  - Gates: anónimo 401, sin fila admin 403 `UNAUTHORIZED`, inactivo 403 `INACTIVE`.
  - Listado: alcance por facultad (3 FICCT), `OUT_OF_SCOPE` 403, superadmin 6, paginación, búsqueda por ticket y saneo de sintaxis PostgREST (`a b c`), `Cache-Control: no-store`.
  - PATCH: operador no resuelve (403), operador mueve a `in_review`, fuera de alcance 403, nota requerida 400, `resolved_at` derivado, transiciones inválidas 409, reapertura, reasignación por alcance/rol, campos desconocidos 400, nota vacía limpia columna, 404.
  - Foto: 403 fuera de alcance, Signed URL propia y para no clasificados (superadmin).
  - Usuarios: 403 no superadmin, listado, creación normalizada, duplicado 409, email/rol/facultad inválidos, bloqueo del último superadmin, campos desconocidos, 404, segundo superadmin y autodegradación con red alterna, pérdida de acceso inmediata.
  - Páginas: `/admin` anónimo → login, admin renderiza panel, correo no autorizado con motivo, sesión autorizada salta el login.
- Hallazgo corregido: el fixture del mock generaba `UAGRM-101` (3 chars, fuera del alfabeto real); se ajustó a códigos realistas de 4 chars (`UAGRM-2ACD`) para que la prueba de búsqueda valide el formato del contrato. No era defecto del producto.
- Limitación: el mock valida el contrato HTTP/REST de la app, no Postgres/RLS reales (ya cubiertos en T1). El flujo Google real sigue pendiente de un proyecto Supabase (T5).

### L6 — T4 evidence (2026-12-16)

- Archivos: `src/app/admin/page.tsx` (server: sesión + catálogo real de facultades), `src/modules/admin/lib/ui.ts` (tipos cliente-seguros, `adminFetch`, formato, CSV con BOM y anti-inyección de fórmulas) y `src/modules/admin/components/{AdminPanel,SummaryView,ReportsView,ReportDetail,AccessView,ui}.tsx`.
- Vistas por rol en una sola página con pestañas: Resumen (6 KPIs reales de `admin_report_stats`, desglose por estado/facultad/tipo y zonas, exportar CSV de todo el alcance), Reportes (filtros estado/tipo/zona/facultad/búsqueda con paginación server-side, tabla en desktop y tarjetas en móvil, modal con foto firmada de 60 s, zonificación y flujo de estados validado por rol) y Accesos (solo superadmin: alta por correo, cambio de rol/alcance y activación; errores del API como `LAST_SUPERADMIN` se muestran tal cual).
- Reglas de rol en UI espejo del API: operador no ve resolver/rechazar ni puede reasignar facultad; autoridad con facultad solo asigna la propia; solo superadmin asigna cualquier facultad o deja "Sin asignar".
- `npx tsc --noEmit` limpio. `npm run build` verde (las 4 rutas admin siguen dinámicas).
- 19 checks de navegador real con Chromium headless (Playwright-core, fuera del repo) contra `next start` + mock Supabase, con cookies de sesión reales:
  - Superadmin: KPIs 6/4/1, desgloses con nombres reales de facultad, bandeja de 6 filas, foto cargada desde Signed URL (`naturalWidth > 0`), PATCH pendiente→en revisión con banner y fila actualizada, alta de acceso `nuevo@gmail.com`, cero errores de página.
  - Autoridad FICCT: KPIs solo 3, sin pestaña Accesos, bandeja sin reportes de otras facultades ni sin clasificar, reapertura de resuelto solo a "En revisión", select de facultad limitado a FICCT, cero errores.
  - Operador en viewport móvil 390×844: layout de tarjetas (tabla oculta), modal con evidencia, sin opciones Resuelto/Rechazado y control de facultad de solo lectura, sin pestaña Accesos, cero errores.
- Hallazgo del mock (no del producto): `storage-js` antepone la base de Storage al `signedURL`, igual que el servicio real; el mock ahora devuelve la ruta relativa y sirve un PNG, para que la prueba de `<img>` sea fiel.
- Limitación: la suite de navegador usa el mock (sin Supabase real ni Postgres); la prueba manual end-to-end en el proyecto Supabase queda documentada en AUDITORIA.md (T5).

### L7 — T5 evidence (2026-12-16)

- `AUDITORIA.md` §7 nueva: qué se implementó (esquema, auth, API, UI con reglas de rol), pasos de Google Cloud Console (consentimiento, OAuth client, redirect URI `https://<ref>.supabase.co/auth/v1/callback`), habilitación en Supabase, URL Configuration (Site URL + `/auth/callback` local y producción), ejecución idempotente de `schema.sql`, `INSERT` del primer `superadmin`, reutilización de las variables de §6.4 sin altas nuevas, y checklist de aceptación en proyecto real.
- §7.3 resume la verificación local real ejecutada: esquema 2x en Postgres 17, 46 checks E2E de API, 19 checks de navegador en 3 roles y viewport móvil, `tsc` y build verdes; el flujo Google completo queda como única prueba manual pendiente.
- Conclusión actualizada con el estado de Fase 2.
- Verificación final: `npx tsc --noEmit` limpio y `npm run build` verde después de todos los cambios.
- Commits de la feature en `feat/mejoras-uagrm`: `ff98599` (schema), `8b21daf` (doc), `e943adc` (auth), `ef244e6` (API), `710eef5` (UI), cierre documental de este paso. Sin push ni PR: decisión del usuario.
