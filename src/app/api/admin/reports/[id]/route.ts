// app/api/admin/reports/[id]/route.ts
// PATCH /api/admin/reports/[id]
//
// Updates status, resolution note, campus zone and (when the role allows it)
// the faculty assignment. Role rules:
//   * every admin role may triage within the allowed transitions
//   * only `superadmin` / `autoridad` may resolve or reject, and both require a
//     resolution note
//   * only `superadmin` may assign any faculty; a scoped `autoridad` may only
//     assign its own faculty; `operador` cannot reassign faculties

import type { NextRequest } from 'next/server'
import { adminError, adminJson, guardAdminApi } from '@/modules/admin/lib/api'
import { canAccessFaculty } from '@/modules/admin/lib/auth'
import {
  canAssignFaculty,
  canClearFacultyAssignment
} from '@/modules/admin/lib/scope'
import {
  canEditResolutionNote,
  canResolveReports,
  statusLabel,
  statusRequiresResolutionNote
} from '@/modules/admin/lib/catalogs'
import {
  mapReportRow,
  REPORT_SELECT_COLUMNS
} from '@/modules/admin/lib/reports'
import {
  FACULTY_CODE_PATTERN,
  hasRequiredResolutionNote,
  isTransitionAllowed,
  isValidReportStatus,
  isValidUuid,
  normalizeResolutionNote,
  normalizeZone
} from '@/modules/admin/lib/validation'
import { getSupabaseAdmin, REPORTS_TABLE } from '@/modules/report/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const ALLOWED_KEYS = new Set([
  'status',
  'resolution_note',
  'campus_zone',
  'faculty_code'
])

interface ExistingReport {
  id: string
  revision: number
  status: string
  faculty_code: string | null
  resolution_note: string | null
}

const isMissingRevision = ({ code, message }: { code: string; message: string }): boolean =>
  (code === '42703' && /\bcolumn\s+(?:\S+\.)?"?revision"?\s+does not exist\b/i.test(message)) ||
  (code === 'PGRST204' && /\bfind the 'revision' column\b/i.test(message))

const missingRevisionResponse = () =>
  adminError(500, 'REPORTS_REVISION_MIGRATION_MISSING',
    'Falta la migración que agrega la columna revision a la tabla de reportes. Consulta PR_CHECKLIST.md.')

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await guardAdminApi()
  if (!guard.ok) return guard.response
  const { admin } = guard

  const { id } = await params
  if (!isValidUuid(id)) {
    return adminError(400, 'INVALID_ID', 'El identificador del reporte no es válido.')
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return adminError(400, 'INVALID_BODY', 'El cuerpo de la petición no es JSON válido.')
  }

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return adminError(400, 'INVALID_BODY', 'El cuerpo de la petición no es válido.')
  }

  const input = body as Record<string, unknown>
  const unknownKeys = Object.keys(input).filter((key) => !ALLOWED_KEYS.has(key))
  if (unknownKeys.length > 0) {
    return adminError(
      400,
      'INVALID_FIELDS',
      `Campos no permitidos: ${unknownKeys.join(', ')}.`
    )
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return adminError(
      503,
      'NOT_CONFIGURED',
      'Supabase no está configurado en el servidor.'
    )
  }

  const { data: existingRow, error: readError } = await supabase
    .from(REPORTS_TABLE)
    .select('id, revision, status, faculty_code, resolution_note')
    .eq('id', id)
    .maybeSingle()

  if (readError) {
    console.error('[admin/reports/:id] read failed:', readError.message)
    if (isMissingRevision(readError)) return missingRevisionResponse()
    return adminError(502, 'DATABASE_FAILED', 'No se pudo leer el reporte.')
  }

  if (!existingRow) {
    return adminError(404, 'NOT_FOUND', 'El reporte no existe.')
  }

  const existing = existingRow as ExistingReport

  if (!canAccessFaculty(admin, existing.faculty_code)) {
    return adminError(403, 'OUT_OF_SCOPE', 'Ese reporte está fuera de tu alcance.')
  }

  const update: Record<string, unknown> = {}

  if ('status' in input) {
    const status = input.status
    if (typeof status !== 'string' || !isValidReportStatus(status)) {
      return adminError(400, 'INVALID_STATUS', 'El estado no es válido.')
    }

    if (status !== existing.status && !isTransitionAllowed(existing.status, status)) {
      return adminError(
        409,
        'INVALID_TRANSITION',
        `No se puede pasar de "${statusLabel(existing.status)}" a "${statusLabel(status)}".`
      )
    }

    if (statusRequiresResolutionNote(status) && !canResolveReports(admin.role)) {
      return adminError(
        403,
        'FORBIDDEN',
        'Tu rol no puede resolver ni rechazar reportes.'
      )
    }

    update.status = status
  }

  if ('resolution_note' in input) {
    if (!canEditResolutionNote(admin.role, existing.status)) {
      return adminError(403, 'FORBIDDEN', 'Tu rol no puede cambiar la nota de un reporte cerrado.')
    }
    const note = normalizeResolutionNote(input.resolution_note)
    if (note === undefined) {
      return adminError(
        400,
        'INVALID_NOTE',
        'La nota de resolución debe tener como máximo 1000 caracteres.'
      )
    }
    update.resolution_note = note
  }

  if ('campus_zone' in input) {
    const zone = normalizeZone(input.campus_zone)
    if (zone === undefined) {
      return adminError(
        400,
        'INVALID_ZONE',
        'La zona debe tener como máximo 80 caracteres.'
      )
    }
    update.campus_zone = zone
  }

  if ('faculty_code' in input) {
    const raw = input.faculty_code

    if (raw === null) {
      if (!canClearFacultyAssignment(admin)) {
        return adminError(
          403,
          'FORBIDDEN',
          'Solo un superadministrador puede quitar la facultad a un reporte.'
        )
      }
      update.faculty_code = null
    } else if (typeof raw === 'string') {
      const code = raw.trim().toUpperCase()

      if (!FACULTY_CODE_PATTERN.test(code)) {
        return adminError(400, 'INVALID_FACULTY', 'El código de facultad no es válido.')
      }

      if (!canAssignFaculty(admin, code)) {
        return adminError(
          403,
          'FORBIDDEN',
          admin.role === 'operador'
            ? 'Tu rol no puede reasignar la facultad de un reporte.'
            : 'Solo puedes asignar tu propia facultad.'
        )
      }

      const { data: faculty, error: facultyError } = await supabase
        .from('faculties')
        .select('code')
        .eq('code', code)
        .eq('is_active', true)
        .maybeSingle()

      if (facultyError) {
        console.error('[admin/reports/:id] faculty lookup failed:', facultyError.message)
        return adminError(502, 'DATABASE_FAILED', 'No se pudo validar la facultad.')
      }

      if (!faculty) {
        return adminError(
          400,
          'UNKNOWN_FACULTY',
          'La facultad indicada no existe o está inactiva.'
        )
      }

      update.faculty_code = code
    } else {
      return adminError(400, 'INVALID_FACULTY', 'El código de facultad no es válido.')
    }
  }

  if (Object.keys(update).length === 0) {
    return adminError(400, 'EMPTY_UPDATE', 'No hay cambios para aplicar.')
  }

  const resultingStatus =
    typeof update.status === 'string' ? update.status : existing.status
  const resultingNote =
    'resolution_note' in update
      ? (update.resolution_note as string | null)
      : existing.resolution_note

  if (!hasRequiredResolutionNote(resultingStatus, resultingNote)) {
    return adminError(
      400,
      'NOTE_REQUIRED',
      'Un reporte resuelto o rechazado debe conservar una nota de resolución.'
    )
  }

  const { data: updatedRow, error: updateError } = await (
    REPORTS_TABLE === 'reports' && existing.status !== 'resolved' && update.status === 'resolved'
    ? supabase.rpc('reward_update_report', { p_id: id, p_revision: existing.revision, p_admin: admin.id, p_patch: update })
    : supabase
    .from(REPORTS_TABLE)
    .update(update)
    .eq('id', id)
    .eq('revision', existing.revision)
  )
    .select(REPORT_SELECT_COLUMNS)
    .maybeSingle()

  if (updateError) {
    console.error('[admin/reports/:id] update failed:', updateError.message)
    if (isMissingRevision(updateError)) return missingRevisionResponse()
    return adminError(502, 'DATABASE_FAILED', 'No se pudo actualizar el reporte.')
  }

  if (!updatedRow) {
    return adminError(409, 'REPORT_CHANGED', 'El reporte cambió. Actualiza la lista antes de volver a intentarlo.')
  }

  return adminJson({
    success: true,
    report: mapReportRow(updatedRow as Record<string, unknown>)
  })
}
