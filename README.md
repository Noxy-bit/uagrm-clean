# EcoUAGRM · Campus Limpio

Aplicación para reportar problemas de limpieza y mantenimiento en la Universidad Autónoma Gabriel René Moreno. Incluye un formulario público con evidencia fotográfica, un mapa de zonas del campus y un panel institucional con permisos por rol y facultad.

## Desarrollo local

Requisitos: Node.js 24 y npm. Desde la raíz:

```sh
npm ci
npm run dev
```

Abra <http://localhost:3000>. El formulario se puede explorar sin credenciales, pero el envío, las estadísticas reales y el acceso institucional necesitan Supabase.

## Supabase

Use un proyecto de desarrollo independiente. Aplique [supabase/schema.sql](supabase/schema.sql) para crear las tablas, políticas RLS y el bucket privado de evidencias. Defina en `.env.local`:

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de desarrollo |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública del cliente |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave privada para el servidor; nunca use el prefijo `NEXT_PUBLIC_` ni la suba al repositorio |

Para acceder al panel, configure Google OAuth en Supabase, autorice `http://localhost:3000/auth/callback` como URL de retorno de la aplicación y registre a los administradores autorizados en `admin_users`. Consulte [AUDITORIA.md](AUDITORIA.md) y [PR_CHECKLIST.md](PR_CHECKLIST.md) para el procedimiento y la verificación.

## Verificación

```sh
npm run lint
npm test
npm run build
```

El flujo de CI ejecuta estos controles sin credenciales de Supabase en cada PR y en cambios a `main`. Los casos que dependen de OAuth, Storage y RLS deben validarse en el proyecto de desarrollo antes de desplegar.
