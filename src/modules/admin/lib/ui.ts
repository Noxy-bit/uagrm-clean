// modules/admin/lib/ui.ts
// Client-safe types and helpers shared by the admin panel components.
// No Next.js, no Supabase, no DOM-exclusive APIs at module scope: it can be
// imported from any client component and unit-tested directly.

import type { AdminRole } from './catalogs'
import { INCIDENT_TYPES } from '@/modules/report/lib/catalogs'
import type { AdminReport } from './reports'

export interface AdminAccount {
  id: string
  email: string
  full_name: string | null
  role: AdminRole
  faculty_scope: string | null
  is_active: boolean
  created_at: string
}

export interface FacultyOption {
  code: string
  name: string
}

export interface AdminStats {
  total: number
  byStatus: Record<string, number>
  byIncidentType: Record<string, number>
  byFaculty: { facultyCode: string | null; count: number }[]
  byZone: { campusZone: string | null; count: number }[]
  resolvedLast7Days: number
  avgResolutionHours: number | null
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

export class AdminApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.code = code
  }
}

interface AdminApiOptions {
  method?: 'GET' | 'POST' | 'PATCH'
  body?: unknown
}

export async function adminFetch<T>(
  path: string,
  { method = 'GET', body }: AdminApiOptions = {}
): Promise<T> {
  const response = await fetch(path, {
    method,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })

  const payload = (await response.json().catch(() => null)) as
    | (Record<string, unknown> & { success?: boolean; code?: string; error?: string })
    | null

  if (!response.ok || payload?.success === false) {
    if (response.status === 401) {
      // This helper runs outside a component lifecycle; a hard navigation also
      // drops stale in-memory admin state after the session expires.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/login?next=/admin')
    }
    throw new AdminApiError(
      response.status,
      payload?.code ?? 'UNKNOWN',
      payload?.error ?? 'No se pudo completar la operación.'
    )
  }

  return payload as T
}

export const errorMessage = (error: unknown): string =>
  error instanceof AdminApiError
    ? error.message
    : 'Ocurrió un error inesperado. Intenta de nuevo.'

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const dateTimeFormat = new Intl.DateTimeFormat('es-BO', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

export const formatDateTime = (value: string | null | undefined): string => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormat.format(date)
}

export const formatHours = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '—'
  if (value < 24) {
    return `${new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 }).format(value)} h`
  }
  const days = value / 24
  return `${new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 }).format(days)} d`
}

export const incidentTypeLabel = (value: string): string => {
  const label = INCIDENT_TYPES.find((option) => option.value === value)?.label ?? value
  return label.replace(/^[\p{Extended_Pictographic}\u200d\ufe0f]+\s*/u, '')
}

export const scopeLabel = (
  facultyScope: string | null,
  faculties: FacultyOption[]
): string => {
  if (facultyScope === null || facultyScope === 'ALL') return 'Toda la UAGRM'
  return faculties.find((faculty) => faculty.code === facultyScope)?.name ?? facultyScope
}

export const STATUS_BADGE_CLASSES: Readonly<Record<string, string>> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  in_review: 'bg-sky-50 text-sky-700 ring-sky-200',
  needs_triage: 'bg-violet-50 text-violet-700 ring-violet-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200'
}

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

const CSV_COLUMNS: { key: keyof AdminReport | 'faculty_display'; label: string }[] = [
  { key: 'ticket_code', label: 'Codigo' },
  { key: 'created_at', label: 'Fecha de reporte' },
  { key: 'status', label: 'Estado' },
  { key: 'incident_type', label: 'Tipo de incidente' },
  { key: 'faculty_display', label: 'Facultad' },
  { key: 'campus_zone', label: 'Zona del campus' },
  { key: 'user_type', label: 'Perfil' },
  { key: 'register_number', label: 'Registro' },
  { key: 'description', label: 'Descripcion' },
  { key: 'resolution_note', label: 'Nota de resolucion' },
  { key: 'resolved_at', label: 'Fecha de resolucion' }
]

/** Escapes a cell and neutralizes spreadsheet formula injection. */
const csvCell = (value: unknown): string => {
  if (value === null || value === undefined) return ''
  let text = String(value)
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`
  }
  return `"${text.replaceAll('"', '""')}"`
}

export const buildReportsCsv = (reports: AdminReport[]): string => {
  const header = CSV_COLUMNS.map((column) => csvCell(column.label)).join(',')
  const rows = reports.map((report) =>
    CSV_COLUMNS.map((column) =>
      csvCell(
        column.key === 'faculty_display'
          ? (report.faculty_name ?? report.faculty_code ?? 'Sin clasificar')
          : report[column.key]
      )
    ).join(',')
  )
  return [header, ...rows].join('\r\n')
}

/** Adds the Excel-friendly UTF-8 BOM. */
export const csvWithBom = (csv: string): string => `\uFEFF${csv}`
