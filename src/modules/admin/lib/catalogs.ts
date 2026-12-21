// modules/admin/lib/catalogs.ts
// Single source of truth for admin roles, report statuses and the transitions
// accepted by PATCH /api/admin/reports/[id].
// Imported by Route Handlers (whitelisting) and by the admin UI (labels), so
// the two can never drift apart.

export const ADMIN_ROLE_OPTIONS = [
  {
    value: 'superadmin',
    label: 'Superadministrador',
    description:
      'Acceso total: reportes de toda la UAGRM y gestión de accesos por correo.'
  },
  {
    value: 'autoridad',
    label: 'Autoridad',
    description:
      'Consulta y resuelve reportes. Si tiene facultad asignada, solo ve esa facultad.'
  },
  {
    value: 'operador',
    label: 'Operador',
    description:
      'Consulta y clasifica reportes (en revisión / triage); no puede resolverlos ni rechazarlos.'
  }
] as const

export type AdminRole = (typeof ADMIN_ROLE_OPTIONS)[number]['value']

export const ALLOWED_ADMIN_ROLES: ReadonlySet<string> = new Set(
  ADMIN_ROLE_OPTIONS.map((option) => option.value)
)

export const REPORT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pendiente', icon: 'schedule' },
  { value: 'in_review', label: 'En revisión', icon: 'visibility' },
  { value: 'needs_triage', label: 'Requiere triage', icon: 'report_problem' },
  { value: 'resolved', label: 'Resuelto', icon: 'check_circle' },
  { value: 'rejected', label: 'Rechazado', icon: 'cancel' }
] as const

export type ReportStatus = (typeof REPORT_STATUS_OPTIONS)[number]['value']

export const ALLOWED_REPORT_STATUSES: ReadonlySet<string> = new Set(
  REPORT_STATUS_OPTIONS.map((option) => option.value)
)

/**
 * Statuses a report may move to from a given status. `resolved` and `rejected`
 * are reopenable through `in_review` so a mistaken resolution can be corrected.
 */
export const STATUS_TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  pending: ['in_review', 'needs_triage', 'resolved', 'rejected'],
  in_review: ['resolved', 'rejected', 'needs_triage'],
  needs_triage: ['in_review', 'resolved', 'rejected'],
  resolved: ['in_review'],
  rejected: ['in_review']
}

export const statusLabel = (status: string): string =>
  REPORT_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status

export const roleLabel = (role: string): string =>
  ADMIN_ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role

/** Only an `autoridad` or `superadmin` may close or reject a report. */
export const canResolveReports = (role: AdminRole): boolean =>
  role === 'superadmin' || role === 'autoridad'

/** Only a `superadmin` manages the access list. */
export const canManageAdminUsers = (role: AdminRole): boolean =>
  role === 'superadmin'

/** `resolved`/`rejected` require a resolution note from the server side. */
export const statusRequiresResolutionNote = (status: string): boolean =>
  status === 'resolved' || status === 'rejected'

export const canEditResolutionNote = (role: AdminRole, currentStatus: string): boolean =>
  !statusRequiresResolutionNote(currentStatus) || canResolveReports(role)
