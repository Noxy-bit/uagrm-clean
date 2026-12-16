'use client'

// modules/admin/components/SummaryView.tsx
// Executive summary: real KPIs from `admin_report_stats` (served by
// GET /api/admin/reports) plus faculty/type/zone breakdowns and a CSV export
// of the full report list in the admin's scope.

import { useEffect, useMemo, useState } from 'react'
import { REPORT_STATUS_OPTIONS } from '@/modules/admin/lib/catalogs'
import type { AdminReport } from '@/modules/admin/lib/reports'
import {
  adminFetch,
  buildReportsCsv,
  csvWithBom,
  errorMessage,
  formatHours,
  incidentTypeLabel,
  type AdminAccount,
  type AdminStats,
  type FacultyOption
} from '@/modules/admin/lib/ui'
import { ErrorBanner, Spinner } from './ui'

interface ReportsResponse {
  success: true
  reports: AdminReport[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
  stats: AdminStats | null
}

interface SummaryViewProps {
  admin: AdminAccount
  faculties: FacultyOption[]
}

const BAR_COLORS = [
  'bg-primary',
  'bg-secondary',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-violet-500',
  'bg-amber-500'
]

function KpiCard({
  label,
  value,
  hint,
  icon
}: {
  label: string
  value: string
  hint?: string
  icon: string
}) {
  return (
    <div className="premium-engineering-card rounded-2xl p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
          {label}
        </p>
        <span className="material-symbols-outlined text-primary/60">{icon}</span>
      </div>
      <p className="mt-2 font-display text-3xl font-extrabold text-on-surface">{value}</p>
      {hint && <p className="mt-1 text-xs text-on-surface-variant">{hint}</p>}
    </div>
  )
}

function BreakdownCard({
  title,
  icon,
  rows
}: {
  title: string
  icon: string
  rows: { key: string; label: string; count: number }[]
}) {
  const max = rows.reduce((acc, row) => Math.max(acc, row.count), 0)
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold text-on-surface">
        <span className="material-symbols-outlined text-lg text-primary">{icon}</span>
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-on-surface-variant">Sin datos todavía.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((row, index) => (
            <li key={row.key}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-on-surface">{row.label}</span>
                <span className="font-semibold tabular-nums text-on-surface-variant">
                  {row.count}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface">
                <div
                  className={`h-full rounded-full ${BAR_COLORS[index % BAR_COLORS.length]}`}
                  style={{ width: `${max > 0 ? Math.max(6, (row.count / max) * 100) : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function SummaryView({ admin, faculties }: SummaryViewProps) {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    adminFetch<ReportsResponse>('/api/admin/reports?page=1&pageSize=1')
      .then((data) => {
        if (!cancelled) {
          setStats(data.stats)
          setError(data.stats ? null : 'No se pudieron calcular los indicadores.')
        }
      })
      .catch((cause) => {
        if (!cancelled) setError(errorMessage(cause))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const facultyNames = useMemo(() => {
    const map = new Map<string, string>()
    faculties.forEach((faculty) => map.set(faculty.code, faculty.name))
    return map
  }, [faculties])

  const statusRows = useMemo(
    () =>
      REPORT_STATUS_OPTIONS.map((option) => ({
        key: option.value,
        label: option.label,
        count: stats?.byStatus[option.value] ?? 0
      })),
    [stats]
  )

  const facultyRows = useMemo(
    () =>
      (stats?.byFaculty ?? [])
        .filter((row) => row.count > 0)
        .map((row) => ({
          key: row.facultyCode ?? 'none',
          label: row.facultyCode
            ? (facultyNames.get(row.facultyCode) ?? row.facultyCode)
            : 'Sin clasificar',
          count: row.count
        })),
    [stats, facultyNames]
  )

  const typeRows = useMemo(
    () =>
      Object.entries(stats?.byIncidentType ?? {})
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([type, count]) => ({ key: type, label: incidentTypeLabel(type), count })),
    [stats]
  )

  const zoneRows = useMemo(
    () =>
      (stats?.byZone ?? [])
        .filter((row) => row.count > 0)
        .slice(0, 8)
        .map((row) => ({
          key: row.campusZone ?? 'none',
          label: row.campusZone ?? 'Sin zona',
          count: row.count
        })),
    [stats]
  )

  const handleExport = async () => {
    setExporting(true)
    setExportError(null)
    try {
      const collected: AdminReport[] = []
      let page = 1
      let totalPages = 1
      do {
        const data = await adminFetch<ReportsResponse>(
          `/api/admin/reports?page=${page}&pageSize=100`
        )
        collected.push(...data.reports)
        totalPages = data.pagination.totalPages
        page += 1
      } while (page <= totalPages && page <= 100)

      const csv = csvWithBom(buildReportsCsv(collected))
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const today = new Date().toISOString().slice(0, 10)
      link.href = url
      link.download = `reportes-uagrm-${today}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (cause) {
      setExportError(errorMessage(cause))
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-on-surface">
            Resumen ejecutivo
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Indicadores en tiempo real del alcance asignado{' '}
            {admin.faculty_scope && admin.faculty_scope !== 'ALL'
              ? `(${facultyNames.get(admin.faculty_scope) ?? admin.faculty_scope})`
              : 'para toda la UAGRM'}
            .
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting || loading || !stats}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-lg">download</span>
          {exporting ? 'Exportando…' : 'Exportar CSV'}
        </button>
      </div>

      <ErrorBanner message={error} />
      <ErrorBanner message={exportError} />

      {loading ? (
        <Spinner label="Calculando indicadores…" />
      ) : stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label="Reportes totales"
              value={String(stats.total)}
              icon="dataset"
              hint="En tu alcance actual"
            />
            <KpiCard
              label="Pendientes"
              value={String(stats.byStatus.pending ?? 0)}
              icon="schedule"
              hint="Sin tomar todavía"
            />
            <KpiCard
              label="En revisión"
              value={String(
                (stats.byStatus.in_review ?? 0) + (stats.byStatus.needs_triage ?? 0)
              )}
              icon="visibility"
              hint="Incluye los que requieren triage"
            />
            <KpiCard
              label="Resueltos"
              value={String(stats.byStatus.resolved ?? 0)}
              icon="check_circle"
              hint={`${stats.resolvedLast7Days} en los últimos 7 días`}
            />
            <KpiCard
              label="Rechazados"
              value={String(stats.byStatus.rejected ?? 0)}
              icon="cancel"
              hint="Reportes descartados con nota"
            />
            <KpiCard
              label="Tiempo medio de resolución"
              value={formatHours(stats.avgResolutionHours)}
              icon="timer"
              hint="Desde la creación hasta la resolución"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <BreakdownCard title="Por estado" icon="donut_small" rows={statusRows} />
            <BreakdownCard
              title="Por facultad"
              icon="account_balance"
              rows={facultyRows}
            />
            <BreakdownCard title="Por tipo de incidente" icon="category" rows={typeRows} />
          </div>

          <BreakdownCard title="Zonas con más reportes" icon="location_on" rows={zoneRows} />
        </>
      ) : null}
    </section>
  )
}
