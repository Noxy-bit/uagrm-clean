'use client'

// modules/admin/components/AdminPanel.tsx
// Client root of the admin panel: role-adapted view switcher.

import { useState } from 'react'
import { canManageAdminUsers, roleLabel } from '@/modules/admin/lib/catalogs'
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

  const tabs: { id: ViewId; label: string; icon: string }[] = [
    { id: 'summary', label: 'Resumen', icon: 'insights' },
    { id: 'reports', label: 'Reportes', icon: 'inbox' }
  ]
  if (canManageAdminUsers(admin.role)) {
    tabs.push({ id: 'access', label: 'Accesos', icon: 'manage_accounts' })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            {roleLabel(admin.role)} · {scopeLabel(admin.faculty_scope, faculties)}
          </p>
          <h1 className="mt-0.5 font-display text-lg font-extrabold text-on-surface">
            {admin.full_name ?? admin.email}
          </h1>
        </div>

        <nav
          aria-label="Secciones del panel"
          className="flex flex-wrap gap-1 rounded-2xl bg-surface p-1"
        >
          {tabs.map((tab) => {
            const active = tab.id === view
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-lg">{tab.icon}</span>
                {tab.label}
              </button>
            )
          })}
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
