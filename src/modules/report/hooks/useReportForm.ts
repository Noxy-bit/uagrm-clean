// hooks/useReportForm.ts
import { useState } from 'react'

import { ReportSubmissionError, sendReport } from '../services/reportService'
import {
  validateReportInput,
  type Coordinates,
  type ReportFieldErrors
} from '../lib/validators'

interface ReportFormState {
  userType: string
  registerNumber: string
  incidentType: string
  description: string
}

const EMPTY_FORM: ReportFormState = {
  userType: '',
  registerNumber: '',
  incidentType: '',
  description: ''
}

const EMPTY_LOCATION: Coordinates = { lat: null, lon: null }

export interface SubmitReportResult {
  success: boolean
  error?: string
  fields?: ReportFieldErrors
}

export const useReportForm = () => {
  const [formData, setFormData] = useState<ReportFormState>(EMPTY_FORM)
  const [location, setLocation] = useState<Coordinates>(EMPTY_LOCATION)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const updateFormData = (field: keyof ReportFormState, value: string) => {
    setFormData((previous) => ({ ...previous, [field]: value }))
  }

  const setLocationCoords = (lat: number, lon: number) => {
    setLocation({ lat, lon })
  }

  /**
   * Validates and submits in one place, using the same validator the API route
   * runs. There is no longer a second, unreachable `validateForm` duplicate.
   */
  const submitReport = async (photo: File | null): Promise<SubmitReportResult> => {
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
      await sendReport(
        {
          userType: formData.userType,
          registerNumber: formData.registerNumber.trim(),
          incidentType: formData.incidentType,
          description: formData.description.trim(),
          // Safe: validateReportInput already rejected null coordinates.
          latitude: location.lat as number,
          longitude: location.lon as number
        },
        photo
      )

      setSubmitted(true)
      setFormData(EMPTY_FORM)
      setLocation(EMPTY_LOCATION)
      setTimeout(() => setSubmitted(false), 3000)

      return { success: true }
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
  }

  return {
    formData,
    location,
    isSubmitting,
    submitted,
    updateFormData,
    setLocationCoords,
    submitReport,
    resetForm
  }
}
