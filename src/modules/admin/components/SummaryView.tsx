'use client'

// modules/admin/components/SummaryView.tsx
// Executive summary: real KPIs from `admin_report_stats`, interactive Leaflet
// campus map, breakdowns by status/faculty/type/zone, and CSV export.

import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  Layers,
  MapPin,
  PieChart,
  Timer,
  XCircle
} from 'lucide-react'
import { REPORT_STATUS_OPTIONS } from '@/modules/admin/lib/catalogs'
import { buildReportsCsv, csvWithBom } from '@/modules/admin/lib/csv'
import type { AdminReport } from '@/modules/admin/lib/reports'
import {
  AdminApiError,
  adminFetch,
  errorMessage,
  formatHours,
  incidentTypeLabel,
  type AdminAccount,
  type AdminStats,
  type FacultyOption
} from '@/modules/admin/lib/ui'
import { CampusMapCard } from './CampusMapCard'
import { ReportDetail } from './ReportDetail'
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
  icon: Icon,
  accentClass = 'text-primary'
}: {
  label: string
  value: string
  hint?: string
  icon: typeof Database
  accentClass?: string
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>
        <Icon className={`h-4 w-4 shrink-0 ${accentClass}`} aria-hidden="true" />
      </div>
      <p className="mt-2 font-display text-2xl font-black tabular-nums text-slate-950 xl:text-3xl">
        {value}
      </p>
      {hint && <p className="mt-1 truncate text-[11px] text-slate-500">{hint}</p>}
    </div>
  )
}

function BreakdownCard({
  title,
  icon: Icon,
  rows
}: {
  title: string
  icon: typeof PieChart
  rows: { key: string; label: string; count: number }[]
}) {
  const max = rows.reduce((acc, row) => Math.max(acc, row.count), 0)
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold text-on-surface">
        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-xs text-on-surface-variant">Sin datos todavía.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((row, index) => (
            <li key={row.key}>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-medium text-on-surface">{row.label}</span>
                <span className="font-mono font-bold tabular-nums text-on-surface-variant">
                  {row.count}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface">
                <div
                  className={`h-full rounded-full ${BAR_COLORS[index % BAR_COLORS.length]}`}
                  style={{
                    width: `${max > 0 ? Math.max(6, (row.count / max) * 100) : 0}%`
                  }}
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
  const [mapReports, setMapReports] = useState<AdminReport[]>([])
  const [refreshKey, setRefreshKey] = useState(0)
  const [loadedKey, setLoadedKey] = useState(-1)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [selected, setSelected] = useState<AdminReport | null>(null)

  const loading = loadedKey !== refreshKey

  useEffect(() => {
    let cancelled = false
    adminFetch<ReportsResponse>('/api/admin/reports?page=1&pageSize=100')
      .then((data) => {
        if (!cancelled) {
          setStats(data.stats)
          setMapReports(data.reports)
          setError(data.stats ? null : 'No se pudieron calcular los indicadores.')
          setLoadedKey(refreshKey)
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(errorMessage(cause))
          setLoadedKey(refreshKey)
        }
      })
    return () => {
      cancelled = true
    }
  }, [refreshKey])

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
        .slice(0, 6)
        .map((row) => ({
          key: row.campusZone ?? 'none',
          label: row.campusZone ?? 'Sin zona',
          count: row.count
        })),
    [stats]
  )

  const handleUpdated = (updated: AdminReport) => {
    setSelected(updated)
    setMapReports((previous) =>
      previous.map((report) => (report.id === updated.id ? updated : report))
    )
    setRefreshKey((k) => k + 1)
  }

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

      if (page <= totalPages) {
        throw new AdminApiError(422, 'EXPORT_LIMIT_EXCEEDED', 'La exportación supera 10 000 reportes. No se descargó un archivo parcial.')
      }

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
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-black text-on-surface">
            Resumen ejecutivo
          </h2>
          <p className="mt-0.5 text-sm text-on-surface-variant">
            Indicadores reales del alcance{' '}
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
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {exporting ? 'Exportando…' : 'Exportar CSV'}
        </button>
      </div>

      <ErrorBanner message={error} />
      <ErrorBanner message={exportError} />

      {loading && !stats ? (
        <Spinner label="Calculando indicadores…" />
      ) : stats ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <KpiCard
              label="Totales"
              value={String(stats.total)}
              icon={Database}
              hint="En tu alcance"
            />
            <KpiCard
              label="Pendientes"
              value={String(stats.byStatus.pending ?? 0)}
              icon={Clock}
              accentClass="text-amber-600"
              hint="Sin asignar"
            />
            <KpiCard
              label="En revisión"
              value={String(
                (stats.byStatus.in_review ?? 0) + (stats.byStatus.needs_triage ?? 0)
              )}
              icon={Eye}
              accentClass="text-sky-600"
              hint="Incluye triage"
            />
            <KpiCard
              label="Resueltos"
              value={String(stats.byStatus.resolved ?? 0)}
              icon={CheckCircle2}
              accentClass="text-emerald-600"
              hint={`${stats.resolvedLast7Days} últimos 7 d`}
            />
            <KpiCard
              label="Rechazados"
              value={String(stats.byStatus.rejected ?? 0)}
              icon={XCircle}
              accentClass="text-rose-600"
              hint="Con nota"
            />
            <KpiCard
              label="Resolución"
              value={formatHours(stats.avgResolutionHours)}
              icon={Timer}
              hint="Promedio"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <CampusMapCard
                reports={mapReports}
                onSelectReport={setSelected}
                heightClassName="h-[350px] xl:h-[430px]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <BreakdownCard title="Por estado" icon={PieChart} rows={statusRows} />
              <BreakdownCard
                title="Zonas con más reportes"
                icon={MapPin}
                rows={zoneRows}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <BreakdownCard
              title="Por facultad"
              icon={Building2}
              rows={facultyRows}
            />
            <BreakdownCard
              title="Por tipo de incidente"
              icon={Layers}
              rows={typeRows}
            />
          </div>
        </>
      ) : null}

      {selected && (
        <ReportDetail
          key={selected.id}
          report={selected}
          admin={admin}
          faculties={faculties}
          onClose={() => setSelected(null)}
          onUpdated={handleUpdated}
        />
      )}
    </section>
  )
}
