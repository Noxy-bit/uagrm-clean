import type { AdminReport } from './reports'

const CSV_COLUMNS: { key: keyof AdminReport | 'faculty_display'; label: string }[] = [
  { key: 'ticket_code', label: 'Codigo' },
  { key: 'created_at', label: 'Fecha de reporte' },
  { key: 'status', label: 'Estado' },
  { key: 'incident_type', label: 'Tipo de incidente' },
  { key: 'faculty_display', label: 'Facultad' },
  { key: 'campus_zone', label: 'Zona del campus' },
  { key: 'user_type', label: 'Perfil' },
  { key: 'resolved_at', label: 'Fecha de resolucion' }
]

/** Escapes a cell and neutralizes spreadsheet formula injection. */
const csvCell = (value: unknown): string => {
  if (value === null || value === undefined) return ''
  let text = String(value)
  if (/^(?:[\t\r\n]|\s*[=+\-@])/.test(text)) {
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
