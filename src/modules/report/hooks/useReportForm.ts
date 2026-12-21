// hooks/useReportForm.ts
import { useState } from 'react'

import { ReportSubmissionError, sendReport } from '../services/reportService'
import { findNearestCampusZone } from '../lib/campusZones'
import {
  validateReportInput,
  type Coordinates,
  type ReportFieldErrors
} from '../lib/validators'

interface ReportFormState {
  userType: string
  registerNumber: string
  incidentType: string
  campusZone: string
  description: string
}

const EMPTY_FORM: ReportFormState = {
  userType: '',
  registerNumber: '',
  incidentType: '',
  campusZone: '',
  description: ''
}

const EMPTY_LOCATION: Coordinates = { lat: null, lon: null }

export interface SubmitReportResult {
  success: boolean
  error?: string
  fields?: ReportFieldErrors
  campusZone?: string | null
  ticketCode?: string | null
}

export const useReportForm = () => {
  const [formData, setFormData] = useState<ReportFormState>(EMPTY_FORM)
  const [location, setLocation] = useState<Coordinates>(EMPTY_LOCATION)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submittedTicketCode, setSubmittedTicketCode] = useState<string | null>(null)

  const updateFormData = (field: keyof ReportFormState, value: string) => {
    setSubmitted(false)
    setSubmittedTicketCode(null)
    setFormData((previous) => ({ ...previous, [field]: value }))
  }

  const setLocationCoords = (lat: number, lon: number) => {
    setSubmitted(false)
    setSubmittedTicketCode(null)
    setLocation({ lat, lon })
    const match = findNearestCampusZone(lat, lon)
    if (match.isWithinCampus) {
      setFormData((previous) =>
        previous.campusZone ? previous : { ...previous, campusZone: match.zone.label }
      )
    }
  }

  /**
   * Validates and submits in one place, using the same validator the API route
   * runs. There is no longer a second, unreachable `validateForm` duplicate.
   */
  const submitReport = async (photo: File | null, linkStudentAccount: boolean): Promise<SubmitReportResult> => {
    const validation = validateReportInput({
      userType: formData.userType,
      registerNumber: formData.registerNumber,
      incidentType: formData.incidentType,
      description: formData.description,
      coordinates: location,
      hasPhoto: photo !== null
    })

    if (!validation.isValid || !photo) {
      const firstError = (Object.values(validation.errors).find((message) => message !== '') ??
        'Revisa los datos del reporte') as string
      return { success: false, error: firstError, fields: validation.errors }
    }

    setIsSubmitting(true)

    try {
      const response = await sendReport(
        {
          userType: formData.userType,
          linkStudentAccount,
          registerNumber: formData.registerNumber.trim(),
          incidentType: formData.incidentType,
          description: formData.description.trim(),
          campusZone: formData.campusZone.trim(),
          // Safe: validateReportInput already rejected null coordinates.
          latitude: location.lat as number,
          longitude: location.lon as number
        },
        photo
      )

      const ticketCode = response.ticketCode ?? null
      setSubmitted(true)
      setSubmittedTicketCode(ticketCode)
      setFormData(EMPTY_FORM)
      setLocation(EMPTY_LOCATION)

      return {
        success: true,
        campusZone: response.campusZone ?? null,
        ticketCode
      }
    } catch (error) {
      if (error instanceof ReportSubmissionError) {
        return { success: false, error: error.message, fields: error.fields }
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al enviar el reporte'
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData(EMPTY_FORM)
    setLocation(EMPTY_LOCATION)
    setSubmitted(false)
    setSubmittedTicketCode(null)
  }

  return {
    formData,
    location,
    isSubmitting,
    submitted,
    submittedTicketCode,
    updateFormData,
    setLocationCoords,
    submitReport,
    resetForm
  }
}
