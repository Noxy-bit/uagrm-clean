// modules/admin/lib/reports.ts
// Column contract and row mapping shared by the admin report endpoints.
// `faculties(name)` relies on the reports_faculty_code_fkey foreign key; the
// embedded relation comes back as an object (many-to-one).

export const REPORT_SELECT_COLUMNS =
  'id, ticket_code, user_type, register_number, incident_type, description, latitude, longitude, status, campus_zone, faculty_code, resolution_note, created_at, resolved_at, faculties(name)'

export interface AdminReport {
  id: string
  ticket_code: string | null
  user_type: string
  register_number: string
  incident_type: string
  description: string | null
  latitude: number
  longitude: number
  status: string
  campus_zone: string | null
  faculty_code: string | null
  resolution_note: string | null
  created_at: string
  resolved_at: string | null
  faculty_name: string | null
}

const embeddedFaculty = (value: unknown): { name?: string } | null => {
  if (Array.isArray(value)) {
    return (value[0] as { name?: string } | undefined) ?? null
  }
  return (value as { name?: string } | null) ?? null
}

export const mapReportRow = (
  row: Record<string, unknown>
): AdminReport => {
  const { faculties, ...rest } = row
  return {
    ...(rest as Omit<AdminReport, 'faculty_name'>),
    faculty_name: embeddedFaculty(faculties)?.name ?? null
  }
}
