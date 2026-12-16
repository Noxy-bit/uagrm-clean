import type { Metadata } from 'next'
import { requireAdminPage } from '@/modules/admin/lib/auth'
import { roleLabel } from '@/modules/admin/lib/catalogs'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Panel administrativo | Campus Limpio UAGRM',
  description: 'Panel de administración de reportes de Campus Limpio UAGRM.',
  robots: 'noindex, nofollow'
}

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode
}) {
  const admin = await requireAdminPage()
  const scope =
    admin.faculty_scope === null || admin.faculty_scope === 'ALL'
      ? 'Toda la UAGRM'
      : admin.faculty_scope
  const displayName = admin.full_name ?? admin.email
  const initial = displayName.trim().charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-uagrm text-white shadow-sm">
              <span className="material-symbols-outlined">dashboard</span>
            </span>
            <div>
              <p className="font-display text-sm font-extrabold leading-tight text-on-surface">
                Panel UAGRM
              </p>
              <p className="text-xs text-on-surface-variant">Campus Limpio</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight text-on-surface">
                {displayName}
              </p>
              <p className="text-xs text-on-surface-variant">
                {roleLabel(admin.role)} · {scope}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-bold text-primary">
              {initial || 'A'}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:border-secondary/40 hover:text-secondary"
              >
                <span className="material-symbols-outlined text-lg">logout</span>
                <span className="hidden sm:inline">Salir</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  )
}
