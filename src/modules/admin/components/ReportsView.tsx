'use client'

// modules/admin/components/ReportsView.tsx
// Report inbox: server-side filters, pagination, Leaflet map view and modal.

import { useEffect, useMemo, useState } from 'react'
import { List, Map as MapIcon, MapPin, RefreshCw, Search } from 'lucide-react'
import { REPORT_STATUS_OPTIONS } from '@/modules/admin/lib/catalogs'
import { hasGlobalScope } from '@/modules/admin/lib/scope'
import { INCIDENT_TYPES } from '@/modules/report/lib/catalogs'
import type { AdminReport } from '@/modules/admin/lib/reports'
import {
  adminFetch,
  errorMessage,
  formatDateTime,
  incidentTypeLabel,
  type AdminAccount,
  type AdminStats,
  type FacultyOption
} from '@/modules/admin/lib/ui'
import { CampusMapCard } from './CampusMapCard'
import { EmptyState, ErrorBanner, Spinner, StatusBadge } from './ui'
import { ReportDetail } from './ReportDetail'

const PAGE_SIZE = 20

interface ReportsResponse {
  success: true
  reports: AdminReport[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
  stats: AdminStats | null
}

interface Filters {
  status: string
  incidentType: string
  zone: string
  faculty: string
  q: string
}

interface ReportsViewProps {
  admin: AdminAccount
  faculties: FacultyOption[]
}

const EMPTY_FILTERS: Filters = {
  status: '',
  incidentType: '',
  zone: '',
  faculty: '',
  q: ''
}

const FILTER_OPTIONS = INCIDENT_TYPES.filter((option) => !option.disabled)

export function ReportsView({ admin, faculties }: ReportsViewProps) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [qDraft, setQDraft] = useState('')
  const [page, setPage] = useState(1)
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [data, setData] = useState<ReportsResponse | null>(null)
  const [fetchedKey, setFetchedKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)
  const [selected, setSelected] = useState<AdminReport | null>(null)

  const global = hasGlobalScope(admin)

  const queryString = useMemo(() => {
    const params = new URLSearchParams()
    params.set('page', String(page))
    params.set('pageSize', String(PAGE_SIZE))
    if (filters.status) params.set('status', filters.status)
    if (filters.incidentType) params.set('incidentType', filters.incidentType)
    if (filters.zone) params.set('zone', filters.zone)
    if (filters.faculty) params.set('faculty', filters.faculty)
    if (filters.q) params.set('q', filters.q)
    return params.toString()
  }, [filters, page])

  const requestKey = `${queryString}#${refreshToken}`
  const loading = fetchedKey !== requestKey

  useEffect(() => {
    let cancelled = false
    adminFetch<ReportsResponse>(`/api/admin/reports?${queryString}`)
      .then((response) => {
        if (!cancelled) {
          setData(response)
          setError(null)
          setFetchedKey(requestKey)
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(errorMessage(cause))
          setFetchedKey(requestKey)
        }
      })

    return () => {
      cancelled = true
    }
  }, [queryString, requestKey])

  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setPage(1)
    setFilters((previous) => ({ ...previous, [key]: value }))
  }

  const zoneOptions = useMemo(
    () =>
      (data?.stats?.byZone ?? [])
        .filter((row) => row.campusZone && row.count > 0)
        .map((row) => row.campusZone as string),
    [data]
  )

  const handleUpdated = (updated: AdminReport) => {
    setSelected(updated)
    setData((previous) =>
      previous
        ? {
            ...previous,
            reports: previous.reports.map((report) =>
              report.id === updated.id ? updated : report
            )
          }
        : previous
    )
  }

  const pagination = data?.pagination
  const reports = data?.reports ?? []

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-black text-on-surface">
            Bandeja de reportes
          </h2>
          <p className="mt-0.5 text-sm text-on-surface-variant">
            Evidencia fotográfica segura, geolocalización y flujo de estados.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'list'
                  ? 'bg-primary text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'map'
                  ? 'bg-primary text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Mapa
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRefreshToken((token) => token + 1)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Actualizar
          </button>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Estado
          </span>
          <select
            value={filters.status}
            onChange={(event) => updateFilter('status', event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="">Todos</option>
            {REPORT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Tipo
          </span>
          <select
            value={filters.incidentType}
            onChange={(event) => updateFilter('incidentType', event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="">Todos</option>
            {FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {incidentTypeLabel(option.value)}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Zona
          </span>
          <select
            value={filters.zone}
            onChange={(event) => updateFilter('zone', event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="">Todas</option>
            {zoneOptions.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>

        {global && (
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
              Facultad
            </span>
            <select
              value={filters.faculty}
              onChange={(event) => updateFilter('faculty', event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="">Todas</option>
              {faculties.map((faculty) => (
                <option key={faculty.code} value={faculty.code}>
                  {faculty.code}
                </option>
              ))}
            </select>
          </label>
        )}

        <form
          className="block text-sm"
          onSubmit={(event) => {
            event.preventDefault()
            updateFilter('q', qDraft)
          }}
        >
          <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
            Buscar
          </span>
          <div className="flex gap-2">
            <input
              type="search"
              value={qDraft}
              onChange={(event) => setQDraft(event.target.value)}
              placeholder="Ticket, descripción…"
              className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="rounded-xl bg-primary px-3 text-white transition-colors hover:bg-primary-dark"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>

      <ErrorBanner message={error} />

      {loading && reports.length === 0 ? (
        <Spinner label="Cargando reportes…" />
      ) : viewMode === 'map' ? (
        <CampusMapCard
          reports={reports}
          onSelectReport={setSelected}
          heightClassName="h-[460px] xl:h-[540px]"
        />
      ) : reports.length === 0 ? (
        <EmptyState message="No hay reportes que coincidan con los filtros." />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-surface text-xs uppercase tracking-wide text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3 font-bold">Ticket</th>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Tipo</th>
                  <th className="px-4 py-3 font-bold">Facultad</th>
                  <th className="px-4 py-3 font-bold">Zona</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <tr key={report.id} className="transition-colors hover:bg-surface/60">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                      {report.ticket_code ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">
                      {formatDateTime(report.created_at)}
                    </td>
                    <td className="px-4 py-3 text-on-surface">
                      {incidentTypeLabel(report.incident_type)}
                    </td>
                    <td className="px-4 py-3 text-on-surface">
                      {report.faculty_code ?? '—'}
                    </td>
                    <td className="max-w-44 truncate px-4 py-3 text-on-surface-variant">
                      {report.campus_zone ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={report.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(report)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary/5"
                      >
                        Revisar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {reports.map((report) => (
              <li
                key={report.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold text-primary">
                      {report.ticket_code ?? '—'}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-on-surface">
                      {incidentTypeLabel(report.incident_type)}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {formatDateTime(report.created_at)} ·{' '}
                      {report.faculty_code ?? 'Sin facultad'}
                    </p>
                  </div>
                  <StatusBadge status={report.status} />
                </div>
                {report.campus_zone && (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs text-on-surface-variant">
                    <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {report.campus_zone}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setSelected(report)}
                  className="mt-3 w-full rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
                >
                  Revisar reporte
                </button>
              </li>
            ))}
          </ul>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-on-surface-variant">
              {pagination?.total ?? 0} reportes · Página {pagination?.page ?? 1} de{' '}
              {pagination?.totalPages ?? 1}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={!pagination || pagination.page <= 1}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={!pagination || pagination.page >= pagination.totalPages}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      )}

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
