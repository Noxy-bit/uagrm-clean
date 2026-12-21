import assert from 'node:assert/strict'
import test from 'node:test'
import type { AdminReport } from '../src/modules/admin/lib/reports'
import { buildReportsCsv, csvWithBom } from '../src/modules/admin/lib/csv'

test('CSV leaves out personal identifiers and free-text notes', () => {
  const report: AdminReport = {
    id: 'internal-id', ticket_code: 'UAGRM-1234', user_type: 'student',
    register_number: '123456789', incident_type: 'waste', description: 'private description',
    latitude: -17.8, longitude: -63.2, status: 'resolved', campus_zone: 'Zona "1"',
    faculty_code: null, resolution_note: 'private resolution', created_at: '2026-01-01',
    resolved_at: null, faculty_name: '  =formula',
  }
  const csv = csvWithBom(buildReportsCsv([report]))
  assert.match(csv, /^\uFEFF/)
  assert.match(csv, /UAGRM-1234/)
  assert.match(csv, /"Zona ""1"""/)
  assert.ok(csv.includes('"\'  =formula"'))
  for (const sensitive of ['123456789', 'internal-id', 'private description', 'private resolution']) {
    assert.ok(!csv.includes(sensitive))
  }
})
