## Recompensas estudiantiles

Aplica `supabase/schema.sql` y las migraciones `202612210001_rls_hardening.sql` y `202612210002_rewards.sql` en ese orden, antes de desplegar. El flujo de recompensas enlaza solo a `public.reports`; una tabla personalizada conserva su flujo sin puntos. Configura el proveedor de correo de Supabase Auth y la plantilla de acceso con `{{ .Token }}` (código de seis dígitos), y revisa los límites de envío del proyecto. La verificación confirma control del correo; no consulta un padrón universitario. Reportar sin cuenta sigue disponible.

La clasificación pública solo devuelve un alias aleatorio y puntos ganados. Los superadministradores tienen alcance global y administran premios y canjes con `GET/POST /api/admin/rewards`. Para comprobar la contabilidad y RLS ejecuta `supabase/rewards.test.sql` únicamente en una base local desechable con el esquema y ambas migraciones aplicados.

Al editar un premio existente, envía en `expectedStock` el stock leído del catálogo y en `stock` el nuevo valor. Si cambiaron las existencias, la API responde `409` y es necesario volver a leer el catálogo.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
