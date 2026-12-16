import type { Metadata } from 'next'
import Link from 'next/link'
import { Building2, LogOut } from 'lucide-react'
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
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-black leading-tight text-primary">
                Campus Limpio UAGRM
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                Piloto FICCT · Panel Operativo
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold leading-tight text-on-surface">
                {displayName}
              </p>
              <p className="text-[11px] font-medium text-on-surface-variant">
                {roleLabel(admin.role)} · {scope}
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-display text-xs font-extrabold text-primary">
              {initial || 'A'}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-secondary/40 hover:text-secondary"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">{children}</main>
    </div>
  )
}
