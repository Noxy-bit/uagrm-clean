// services/reportService.ts
import type { ReportFieldErrors } from '../lib/validators'

export interface ReportData {
  linkStudentAccount?: boolean
  userType: string
  registerNumber: string
  incidentType: string
  description: string
  latitude: number
  longitude: number
  campusZone?: string
}

export interface ReportResponse {
  success: boolean
  reportId?: string
  ticketCode?: string | null
  photoPath?: string
  photoSizeBytes?: number
  campusZone?: string | null
  facultyCode?: string | null
}

interface ErrorPayload {
  success?: false
  code?: string
  error?: string
  fields?: ReportFieldErrors
}

/**
 * Carries the server's real diagnosis up to the UI.
 *
 * The previous implementation collapsed every failure into a fixed string,
 * which is exactly how a placeholder backend URL survived unnoticed in
 * production.
 */
export class ReportSubmissionError extends Error {
  readonly status: number
  readonly code?: string
  readonly fields?: ReportFieldErrors

  constructor(message: string, status: number, code?: string, fields?: ReportFieldErrors) {
    super(message)
    this.name = 'ReportSubmissionError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

const parseJson = async (response: Response): Promise<ErrorPayload | ReportResponse | null> => {
  try {
    return (await response.json()) as ErrorPayload | ReportResponse
  } catch {
    return null
  }
}

export const sendReport = async (
  data: ReportData,
  photoFile: File
): Promise<ReportResponse> => {
  const formData = new FormData()

  formData.append('userType', data.userType)
  if (data.linkStudentAccount) formData.append('linkStudentAccount', 'true')
  formData.append('registerNumber', data.registerNumber)
  formData.append('incidentType', data.incidentType)
  formData.append('description', data.description)
  formData.append('latitude', String(data.latitude))
  formData.append('longitude', String(data.longitude))
  if (data.campusZone && data.campusZone.trim() !== '') {
    formData.append('campusZone', data.campusZone.trim())
  }
  formData.append('photo', photoFile)

  let response: Response
  try {
    // Same-origin relative URL: no CORS, no placeholder host to forget.
    response = await fetch('/api/reports', {
      method: 'POST',
      body: formData
    })
  } catch {
    throw new ReportSubmissionError(
      'No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.',
      0,
      'NETWORK_ERROR'
    )
  }

  const payload = await parseJson(response)

  if (!response.ok) {
    const errorPayload = (payload ?? {}) as ErrorPayload
    throw new ReportSubmissionError(
      errorPayload.error ?? `El servidor respondió con el código ${response.status}`,
      response.status,
      errorPayload.code,
      errorPayload.fields
    )
  }

  return (payload ?? { success: true }) as ReportResponse
}
