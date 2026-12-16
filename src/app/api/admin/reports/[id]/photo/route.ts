// app/api/admin/reports/[id]/photo/route.ts
// GET /api/admin/reports/[id]/photo
//
// Issues a short-lived signed URL for the private `reports` bucket. The bucket
// stays private: the browser never receives a public path, only this temporary
// URL, and only after the admin row and the faculty scope are verified.

import type { NextRequest } from 'next/server'
import { adminError, adminJson, guardAdminApi } from '@/modules/admin/lib/api'
import { canAccessFaculty } from '@/modules/admin/lib/auth'
import { isValidUuid } from '@/modules/admin/lib/validation'
import {
  getSupabaseAdmin,
  REPORTS_BUCKET,
  REPORTS_TABLE
} from '@/modules/report/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const PHOTO_URL_TTL_SECONDS = 60

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await guardAdminApi()
  if (!guard.ok) return guard.response
  const { admin } = guard

  const { id } = await params
  if (!isValidUuid(id)) {
    return adminError(400, 'INVALID_ID', 'El identificador del reporte no es válido.')
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return adminError(
      503,
      'NOT_CONFIGURED',
      'Supabase no está configurado en el servidor.'
    )
  }

  const { data: report, error: readError } = await supabase
    .from(REPORTS_TABLE)
    .select('id, photo_path, faculty_code')
    .eq('id', id)
    .maybeSingle()

  if (readError) {
    console.error('[admin/reports/:id/photo] read failed:', readError.message)
    return adminError(502, 'DATABASE_FAILED', 'No se pudo leer el reporte.')
  }

  if (!report) {
    return adminError(404, 'NOT_FOUND', 'El reporte no existe.')
  }

  if (!canAccessFaculty(admin, report.faculty_code as string | null)) {
    return adminError(403, 'OUT_OF_SCOPE', 'Ese reporte está fuera de tu alcance.')
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(REPORTS_BUCKET)
    .createSignedUrl(report.photo_path as string, PHOTO_URL_TTL_SECONDS)

  if (signError || !signed?.signedUrl) {
    console.error(
      '[admin/reports/:id/photo] signed URL failed:',
      signError?.message ?? 'empty result'
    )
    return adminError(
      502,
      'STORAGE_FAILED',
      'No se pudo generar el enlace temporal de la evidencia.'
    )
  }

  return adminJson({
    success: true,
    url: signed.signedUrl,
    expiresIn: PHOTO_URL_TTL_SECONDS
  })
}
