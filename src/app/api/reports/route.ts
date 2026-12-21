// app/api/reports/route.ts
// The report intake endpoint.
//
// Fase 0 scope: server-side validation, a real URL for the client, and explicit
// failure modes. Persistence requires the Supabase environment to be present;
// when it is missing this route returns 503 instead of pretending the report was
// saved. Creating the table, bucket and RLS policies is Fase 1 work.

import { NextResponse } from 'next/server'
import { isIP } from 'node:net'
import { createIntakeRateLimit } from '@/modules/report/lib/intakeRateLimit'

import {
  DESCRIPTION_MAX_LENGTH,
  isAllowedPhotoMimeType,
  validateReportInput,
  type ReportFieldErrors
} from '@/modules/report/lib/validators'
import { MAX_UPLOAD_BYTES } from '@/modules/report/lib/compressImage'
import {
  findCampusZoneByLabel,
  findNearestCampusZone
} from '@/modules/report/lib/campusZones'
import {
  getSupabaseAdmin,
  REPORTS_BUCKET,
  REPORTS_TABLE
} from '@/modules/report/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const intakeRateLimit = createIntakeRateLimit()

interface ErrorBody {
  success: false
  code: string
  error: string
  fields?: ReportFieldErrors
}

const errorResponse = (status: number, code: string, error: string, fields?: ReportFieldErrors) =>
  NextResponse.json<ErrorBody>({ success: false, code, error, ...(fields ? { fields } : {}) }, { status })

const extensionFor = (mimeType: string): string => {
  if (mimeType === 'image/webp') return 'webp'
  if (mimeType === 'image/png') return 'png'
  return 'jpg'
}

const readTextField = (formData: FormData, key: string): string => {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

export async function POST(request: Request) {
  const forwarded = process.env.VERCEL === '1'
    ? request.headers.get('x-vercel-forwarded-for')?.trim()
    : null
  const rateLimited = (retryAfter: number) => NextResponse.json<ErrorBody>(
    { success: false, code: 'RATE_LIMITED', error: 'Demasiadas solicitudes. Espera un minuto antes de volver a intentar.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter), 'Cache-Control': 'no-store' } }
  )
  const addressLimit = intakeRateLimit.byAddress(forwarded && isIP(forwarded) ? forwarded : null)
  if (addressLimit) return rateLimited(addressLimit)

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return errorResponse(400, 'INVALID_BODY', 'El cuerpo de la petición no es un formulario válido')
  }

  const userType = readTextField(formData, 'userType')
  const registerNumber = readTextField(formData, 'registerNumber').trim()
  const incidentType = readTextField(formData, 'incidentType')
  const description = readTextField(formData, 'description').trim()
  const requestedZone = readTextField(formData, 'campusZone').trim().slice(0, 80)

  const latitudeRaw = readTextField(formData, 'latitude')
  const longitudeRaw = readTextField(formData, 'longitude')
  const latitude = latitudeRaw === '' ? Number.NaN : Number(latitudeRaw)
  const longitude = longitudeRaw === '' ? Number.NaN : Number(longitudeRaw)

  const photo = formData.get('photo')
  const hasPhoto = photo instanceof File && photo.size > 0

  // --- Field validation (shared with the client) ---------------------------
  const validation = validateReportInput({
    userType,
    registerNumber,
    incidentType,
    description,
    coordinates: {
      lat: Number.isFinite(latitude) ? latitude : null,
      lon: Number.isFinite(longitude) ? longitude : null
    },
    hasPhoto
  })

  if (!validation.isValid) {
    return errorResponse(422, 'VALIDATION_FAILED', 'Revisa los datos del reporte', validation.errors)
  }

  // --- Upload guards ------------------------------------------------------
  if (!(photo instanceof File)) {
    return errorResponse(422, 'MISSING_PHOTO', 'El reporte requiere una fotografía')
  }

  if (!isAllowedPhotoMimeType(photo.type)) {
    return errorResponse(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'La evidencia debe ser una imagen JPEG, PNG o WebP'
    )
  }

  if (photo.size > MAX_UPLOAD_BYTES) {
    return errorResponse(
      413,
      'PAYLOAD_TOO_LARGE',
      `La imagen supera el máximo de ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB`
    )
  }

  if (description.length > DESCRIPTION_MAX_LENGTH) {
    return errorResponse(
      422,
      'DESCRIPTION_TOO_LONG',
      `Las observaciones no pueden superar ${DESCRIPTION_MAX_LENGTH} caracteres`
    )
  }

  // --- Canonical campus zoning ---------------------------------------------
  let resolvedZone: string | null = requestedZone || null
  let resolvedFaculty: string | null = null

  if (resolvedZone) {
    const matchedZone = findCampusZoneByLabel(resolvedZone)
    if (!matchedZone) {
      return errorResponse(
        422,
        'INVALID_CAMPUS_ZONE',
        'La zona del campus seleccionada no pertenece al catálogo UAGRM.'
      )
    }
    resolvedZone = matchedZone.label
    resolvedFaculty = matchedZone.facultyCode
  } else {
    const nearest = findNearestCampusZone(latitude, longitude)
    if (nearest.isWithinCampus) {
      resolvedZone = nearest.zone.label
      resolvedFaculty = nearest.zone.facultyCode
    }
  }

  const validatedLimit = intakeRateLimit.validated()
  if (validatedLimit) return rateLimited(validatedLimit)

  // --- Persistence --------------------------------------------------------
  const supabase = getSupabaseAdmin()

  if (!supabase) {
    return errorResponse(
      503,
      'PERSISTENCE_NOT_CONFIGURED',
      'El almacenamiento de reportes todavía no está configurado. Faltan variables de entorno de Supabase.'
    )
  }

  const reportId = globalThis.crypto.randomUUID()
  const period = new Date().toISOString().slice(0, 7)
  const extension = extensionFor(photo.type)
  const photoPath = `${period}/${reportId}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from(REPORTS_BUCKET)
    .upload(photoPath, photo, { contentType: photo.type, upsert: false })

  if (uploadError) {
    return errorResponse(502, 'STORAGE_FAILED', `No se pudo guardar la imagen: ${uploadError.message}`)
  }

  const { data: insertedRow, error: insertError } = await supabase
    .from(REPORTS_TABLE)
    .insert({
      id: reportId,
      user_type: userType,
      register_number: registerNumber,
      incident_type: incidentType,
      description: description === '' ? null : description,
      latitude,
      longitude,
      campus_zone: resolvedZone,
      faculty_code: resolvedFaculty,
      photo_path: photoPath,
      photo_mime_type: photo.type,
      photo_size_bytes: photo.size,
      status: 'pending'
    })
    .select('ticket_code')
    .single()

  if (insertError) {
    // Do not leave an orphan object behind.
    await supabase.storage.from(REPORTS_BUCKET).remove([photoPath])
    return errorResponse(502, 'DATABASE_FAILED', `No se pudo registrar el reporte: ${insertError.message}`)
  }

  const ticketCode =
    (insertedRow as { ticket_code?: string | null } | null)?.ticket_code ?? null

  return NextResponse.json(
    {
      success: true,
      reportId,
      ticketCode,
      photoPath,
      photoSizeBytes: photo.size,
      campusZone: resolvedZone,
      facultyCode: resolvedFaculty
    },
    { status: 201 }
  )
}
