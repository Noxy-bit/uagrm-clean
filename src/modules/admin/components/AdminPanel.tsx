'use client'

// modules/admin/components/AdminPanel.tsx
// Client root of the admin panel: role-adapted view switcher.

import { useState } from 'react'
import Link from 'next/link'
import { BarChart3, Gift, Inbox, Users } from 'lucide-react'
import { canManageAdminUsers, roleLabel } from '@/modules/admin/lib/catalogs'
import { canManageRewards } from '@/modules/admin/lib/rewards'
import {
  scopeLabel,
  type AdminAccount,
  type FacultyOption
} from '@/modules/admin/lib/ui'
import { AccessView } from './AccessView'
import { ReportsView } from './ReportsView'
import { SummaryView } from './SummaryView'

type ViewId = 'summary' | 'reports' | 'access'

interface AdminPanelProps {
  admin: AdminAccount
  faculties: FacultyOption[]
}

export function AdminPanel({ admin, faculties }: AdminPanelProps) {
  const [view, setView] = useState<ViewId>('summary')

  const tabs: { id: ViewId; label: string; icon: typeof BarChart3 }[] = [
    { id: 'summary', label: 'Resumen', icon: BarChart3 },
    { id: 'reports', label: 'Reportes', icon: Inbox }
  ]
  if (canManageAdminUsers(admin.role)) {
    tabs.push({ id: 'access', label: 'Accesos', icon: Users })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-primary">
            {roleLabel(admin.role)}
          </span>
          <span className="text-xs font-semibold text-slate-600">
            Alcance: <strong className="text-slate-900">{scopeLabel(admin.faculty_scope, faculties)}</strong>
          </span>
        </div>

        <nav
          aria-label="Secciones del panel"
          className="flex flex-wrap gap-1 rounded-xl bg-surface p-1"
        >
          {tabs.map((tab) => {
            const active = tab.id === view
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                  active
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            )
          })}
          {canManageRewards(admin) && (
            <Link href="/admin/recompensas" className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900 sm:text-sm">
              <Gift className="h-4 w-4" aria-hidden="true" /> Recompensas
            </Link>
          )}
        </nav>
      </div>

      {view === 'summary' && <SummaryView admin={admin} faculties={faculties} />}
      {view === 'reports' && <ReportsView admin={admin} faculties={faculties} />}
      {view === 'access' && canManageAdminUsers(admin.role) && (
        <AccessView admin={admin} faculties={faculties} />
      )}
    </div>
  )
}
