import { requireAdminPage } from '@/modules/admin/lib/auth'
import { roleLabel } from '@/modules/admin/lib/catalogs'

export default async function AdminHomePage() {
  const admin = await requireAdminPage()
  const scope =
    admin.faculty_scope === null || admin.faculty_scope === 'ALL'
      ? 'Toda la UAGRM'
      : admin.faculty_scope

  return (
    <section className="premium-engineering-card rounded-4xl p-8 sm:p-10">
      <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
        <span className="material-symbols-outlined text-base">verified_user</span>
        Sesión verificada
      </p>
      <h1 className="font-display text-3xl font-extrabold text-on-surface">
        Bienvenido, {admin.full_name ?? admin.email}
      </h1>
      <p className="mt-2 max-w-xl text-sm text-on-surface-variant">
        Tu correo está autorizado en la lista de administradores. El resumen
        ejecutivo, la bandeja de reportes y la gestión de accesos se habilitan en
        las siguientes entregas de la Fase 2.
      </p>

      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-surface p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Correo
          </dt>
          <dd className="mt-1 truncate text-sm font-semibold text-on-surface">
            {admin.email}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Rol
          </dt>
          <dd className="mt-1 text-sm font-semibold text-on-surface">
            {roleLabel(admin.role)}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface p-4">
          <dt className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Alcance
          </dt>
          <dd className="mt-1 text-sm font-semibold text-on-surface">{scope}</dd>
        </div>
      </dl>
    </section>
  )
}
