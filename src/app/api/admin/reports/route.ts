// app/api/admin/reports/route.ts
// GET /api/admin/reports
//
// Paginated, filtered report inbox plus the aggregated KPIs of the same scope.
// Faculty scoping is enforced here on top of the RLS policy: a scoped
// `autoridad` can only ever request its own faculty.

import type { NextRequest } from 'next/server'
import { adminError, adminJson, guardAdminApi } from '@/modules/admin/lib/api'
import { hasGlobalScope } from '@/modules/admin/lib/auth'
import {
  mapReportRow,
  REPORT_SELECT_COLUMNS,
  type AdminReport
} from '@/modules/admin/lib/reports'
import {
  FACULTY_CODE_PATTERN,
  PAGE_SIZE_DEFAULT,
  PAGE_SIZE_MAX,
  parsePositiveInt,
  sanitizeSearchTerm,
  ZONE_MAX_LENGTH
} from '@/modules/admin/lib/validation'
import { ALLOWED_REPORT_STATUSES } from '@/modules/admin/lib/catalogs'
import { ALLOWED_INCIDENT_TYPES } from '@/modules/report/lib/catalogs'
import { getSupabaseAdmin, REPORTS_TABLE } from '@/modules/report/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const guard = await guardAdminApi()
  if (!guard.ok) return guard.response
  const { admin } = guard

  const params = request.nextUrl.searchParams
  const page = parsePositiveInt(params.get('page'), 1, 1, 100_000)
  const pageSize = parsePositiveInt(
    params.get('pageSize'),
    PAGE_SIZE_DEFAULT,
    1,
    PAGE_SIZE_MAX
  )

  const status = (params.get('status') ?? '').trim()
  if (status && !ALLOWED_REPORT_STATUSES.has(status)) {
    return adminError(400, 'INVALID_STATUS', 'El estado solicitado no es válido.')
  }

  const incidentType = (params.get('incidentType') ?? '').trim()
  if (incidentType && !ALLOWED_INCIDENT_TYPES.has(incidentType)) {
    return adminError(
      400,
      'INVALID_INCIDENT_TYPE',
      'El tipo de incidente solicitado no es válido.'
    )
  }

  const zone = (params.get('zone') ?? '').trim()
  if (zone.length > ZONE_MAX_LENGTH) {
    return adminError(400, 'INVALID_ZONE', 'La zona solicitada no es válida.')
  }

  const search = sanitizeSearchTerm(params.get('q') ?? '')

  const requestedFaculty = (params.get('faculty') ?? '').trim().toUpperCase()
  let facultyFilter: string | null = null

  if (!hasGlobalScope(admin)) {
    // `admin.faculty_scope` is non-null here: hasGlobalScope accepted only
    // superadmin / null / 'ALL' before this branch.
    facultyFilter = admin.faculty_scope as string
    if (requestedFaculty && requestedFaculty !== facultyFilter) {
      return adminError(
        403,
        'OUT_OF_SCOPE',
        'Tu alcance no incluye esa facultad.'
      )
    }
  } else if (
    requestedFaculty &&
    requestedFaculty !== 'ALL' &&
    FACULTY_CODE_PATTERN.test(requestedFaculty)
  ) {
    facultyFilter = requestedFaculty
  } else if (requestedFaculty && requestedFaculty !== 'ALL') {
    return adminError(400, 'INVALID_FACULTY', 'El código de facultad no es válido.')
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return adminError(
      503,
      'NOT_CONFIGURED',
      'Supabase no está configurado en el servidor.'
    )
  }

  let query = supabase
    .from(REPORTS_TABLE)
    .select(REPORT_SELECT_COLUMNS, { count: 'exact' })

  if (status) query = query.eq('status', status)
  if (incidentType) query = query.eq('incident_type', incidentType)
  if (facultyFilter) query = query.eq('faculty_code', facultyFilter)
  if (zone) query = query.eq('campus_zone', zone)
  if (search) {
    query = query.or(
      [
        `ticket_code.ilike.%${search}%`,
        `description.ilike.%${search}%`,
        `campus_zone.ilike.%${search}%`,
        `register_number.ilike.%${search}%`
      ].join(',')
    )
  }

  const from = (page - 1) * pageSize
  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + pageSize - 1)

  if (error) {
    console.error('[admin/reports] list failed:', error.message)
    return adminError(
      502,
      'DATABASE_FAILED',
      'No se pudieron consultar los reportes.'
    )
  }

  const reports: AdminReport[] = (data ?? []).map((row) =>
    mapReportRow(row as Record<string, unknown>)
  )

  // KPIs are best-effort: the inbox must still render if the aggregate fails.
  const statsFaculty = facultyFilter ?? 'ALL'
  const { data: stats, error: statsError } = await supabase.rpc(
    'admin_report_stats',
    { p_faculty: statsFaculty }
  )
  if (statsError) {
    console.error('[admin/reports] stats failed:', statsError.message)
  }

  const total = count ?? 0

  return adminJson({
    success: true,
    reports,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize))
    },
    stats: statsError ? null : stats,
    filters: {
      status,
      incidentType,
      zone,
      faculty: facultyFilter ?? 'ALL',
      q: search
    }
  })
}
