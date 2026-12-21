# PR Checklist — Auditoría quirúrgica Fase 2/3

## Migración de endurecimiento de RLS

En un entorno nuevo, ejecute `supabase/schema.sql` y luego
`supabase/migrations/202612210001_rls_hardening.sql`. En un entorno con el
esquema base, ejecute solo la migración antes de desplegar la nueva API (el
PATCH administrativo depende de `reports.revision`). Si se vuelve a ejecutar
el esquema base, vuelva a ejecutar también la migración.

Si `SUPABASE_REPORTS_TABLE` apunta a una tabla distinta de `reports`, la
migración base no la modifica. Después de la migración y antes de desplegar
la API, sustituya `public.mi_tabla_reportes` por la tabla real y ejecute:

```sql
begin;
alter table public.mi_tabla_reportes
  add column if not exists revision bigint not null default 0;
drop trigger if exists reports_increment_revision on public.mi_tabla_reportes;
create trigger reports_increment_revision before update on public.mi_tabla_reportes
  for each row execute function public.reports_increment_revision();
commit;
```

El valor inicial es `0` y el trigger incrementa la revisión en cada actualización.
Estos pasos solo configuran el control de concurrencia; los permisos y las
políticas RLS de la tabla personalizada deben configurarse por separado.

- `anon` solo puede consultar la columna `reports.id` para el sondeo de salud,
  que siempre obtiene cero filas. El formulario público escribe mediante la API,
  no directamente en Supabase.
- Los usuarios autenticados solo pueden leer el catálogo de facultades de
  forma directa. La API administrativa valida la sesión con Supabase Auth y
  determina rol y alcance por una fila activa de `admin_users`, no por metadatos
  que el cliente pueda escribir. El bucket de evidencias permanece privado;
  la API solo firma enlaces de 60 segundos dentro del alcance autorizado.
- Una autoridad o superadministrador puede cerrar un reporte con nota. Los
  operadores pueden reabrir para revisión según el flujo vigente, pero no
  pueden alterar la nota mientras el reporte esté cerrado. Un cambio de
  revisión entre lectura y escritura devuelve `409`.
- La restricción de notas no modifica datos históricos. Antes de validarla
  sobre filas antiguas, revise los tickets cerrados sin nota y corrija con
  evidencia, sin inventar notas retroactivas.

Prueba SQL reproducible: `psql -X -f supabase/tests/rls-hardening.sql`
exclusivamente contra una base PostgreSQL local vacía y descartable. El
script simula roles y tablas básicas de Supabase; no verifica PostgREST,
OAuth ni la emisión real de URLs firmadas.

## Auditoría original

**Rama:** `feat/mejoras-uagrm`  
**Fecha:** 2026-12-16  
**Alcance:** seguridad, coherencia Fase 2/Fase 3 y QA ligero. Sin rediseño de UI ni features nuevas.

## 1. Veredicto de auditoría

- [x] **Coherencia `faculty_code`:** todos los códigos que puede emitir `campusZones.ts` (`FICCT`, `FCET`, `FP`, `FCEAF`, `FCH`, `FCJPS`, `FMVZ`) existen exactamente en el seed de `public.faculties`; la FK `reports_faculty_code_fkey` no debería rechazar esos inserts.
- [x] **`GET /api/stats`:** expone solo agregados (`total`, estados, promedio y conteos por zona piloto). No devuelve `register_number`, `description`, `photo_path`, correos ni coordenadas individuales. Sin Supabase responde `200` con contadores en cero y `configured: false`.
- [x] **Service Role Key:** `SUPABASE_SERVICE_ROLE_KEY` queda aislada en `src/modules/report/lib/supabaseAdmin.ts`; no aparece en `.next/static` ni es alcanzable desde el grafo de imports de componentes cliente.
- [x] **Control de acceso:** `/admin` redirige anónimos a `/login`; `/api/admin/**` usa autenticación validada servidor-side y correo activo en `admin_users`; correos no registrados/inactivos reciben `403`.
- [x] **Roles:** `/api/admin/users` es exclusivo de `superadmin`; `operador` y `autoridad` reciben `403`. La matriz quedó cubierta por tests.
- [x] **Fotos:** el bucket `reports` permanece privado; las evidencias solo salen por Signed URL de **60 segundos** tras validar rol y alcance de facultad.
- [x] **Mapa Leaflet:** carga solo en cliente (`ssr: false`), filtra coordenadas no numéricas, muestra estado vacío con 0 reportes y tolera reportes sin zona/facultad al cambiar filtros.

## 2. Correcciones aplicadas

1. Se cerró una escalación de privilegio: un `operador` con facultad asignada podía reasignar `faculty_code`. Ahora solo `superadmin` asigna cualquier facultad y una `autoridad` con alcance solo asigna la suya.
2. La UI de detalle quedó alineada con esa matriz y ya no ofrece reasignación a operadores.
3. Un reporte `resolved`/`rejected` ya no puede quedar sin nota de resolución por un PATCH posterior.
4. `POST /api/reports` ahora acepta solo `image/jpeg`, `image/png` y `image/webp`, coherentes con la tabla y el bucket.
5. La zona enviada al intake debe pertenecer al catálogo UAGRM; se rechazan zonas arbitrarias antes de subir evidencia.
6. Se permite limpiar `campus_zone` correctamente (`null`) desde el panel.
7. Se endureció la frontera servidor/cliente con `server-only` y tests estáticos de grafo de imports.
8. Se agregaron headers HTTP de seguridad (`nosniff`, `DENY`, Referrer-Policy, Permissions-Policy y HSTS).
9. Se actualizó Next.js de `16.2.7` a `16.5.2` por vulnerabilidades críticas; se eliminaron dependencias no usadas (`@supabase/auth-helpers-nextjs`, `react-select`). `npm audit`: **0 vulnerabilidades**.
10. Se agregó una suite ligera de **20 tests** con `node --test`, sin agregar frameworks de testing.

## 3. Verificación local obligatoria

```bash
npm ci
npx tsc --noEmit
npm run lint
npm test
npm run build
npm audit
```

Resultado en esta auditoría: **todos en verde**.

Smoke test opcional sin credenciales de Supabase:

```bash
npm run start -- -p 3100
curl -i http://127.0.0.1:3100/api/stats
curl -I http://127.0.0.1:3100/admin
curl -i http://127.0.0.1:3100/api/admin/reports
```

Esperado sin `.env`:

- `/api/stats` → `200` con `configured:false` y contadores en cero.
- `/admin` → `307` a `/login?next=%2Fadmin`.
- `/api/admin/reports` → `503` por Supabase no configurado. Con Supabase configurado, un anónimo debe recibir `401`.

Verificación adicional del bundle cliente:

```bash
grep -R "SUPABASE_SERVICE_ROLE_KEY\|supabaseAdmin must never" .next/static
# Esperado: sin resultados
```

## 4. Pasos exactos para mergear a `main` (no ejecutados en esta auditoría)

```bash
git checkout main
git pull --ff-only origin main
git merge --no-ff feat/mejoras-uagrm

npm ci
npx tsc --noEmit
npm run lint
npm test
npm run build

git push origin main
```

Si `main` está protegida, crear PR y mergear solo con checks en verde:

```bash
gh pr create --base main --head feat/mejoras-uagrm --fill
gh pr checks --watch
gh pr merge --merge
```

Antes de la demo, confirmar en Supabase que ya se ejecutó `supabase/schema.sql` completo y que existe al menos un `superadmin` activo en `public.admin_users`.

## 5. Validación de `supabase-keepalive.yml`

1. En GitHub: **Settings → Secrets and variables → Actions → Variables**, crear `APP_URL` con el origen desplegado, por ejemplo `https://campus-limpio-uagrm.vercel.app`.
2. Después del merge a `main`, ejecutar manualmente:

```bash
gh workflow run supabase-keepalive.yml --ref main
gh run list --workflow=supabase-keepalive.yml --limit 1
gh run watch <RUN_ID> --exit-status
```

3. Validación manual equivalente:

```bash
curl -i "$APP_URL/api/health"
```

Esperado: `HTTP 200` con `"database":"ok"`. Si responde `503`, revisar variables de entorno de Vercel/Supabase o si el proyecto Free está pausado.

## 6. Pendientes recomendados antes de producción institucional

- [ ] Agregar rate limiting anti-spam o captcha para `POST /api/reports` (el endpoint público aún puede ser abusado por scripts).
- [ ] Validar el seed provisional de facultades contra el directorio institucional oficial vigente.
- [ ] Confirmar en Supabase Auth las URLs exactas de redirect de Google OAuth para producción y preview.
