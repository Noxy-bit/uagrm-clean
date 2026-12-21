// modules/report/lib/validators.ts
// Shared validation contract for the report flow.
//
// This module is imported by BOTH the client form and the API route. That is
// deliberate: the server is the only authority that matters, and having one
// implementation means the browser and the server can never disagree about
// what a valid report looks like.
//
// No React, no DOM, no Next.js imports here — it must run in either runtime.

import { ALLOWED_INCIDENT_TYPES, ALLOWED_USER_TYPES } from './catalogs'

/**
 * UAGRM student registration number.
 * Business decision: exactly 9 numeric digits. We intentionally do NOT depend
 * on the official student directory (padrón) at this phase.
 */
export const REGISTER_NUMBER_PATTERN = /^\d{9}$/
export const REGISTER_NUMBER_LENGTH = 9
export const DESCRIPTION_MAX_LENGTH = 500

/** Exact image encodings accepted by the database constraint and Storage bucket. */
export const ALLOWED_PHOTO_MIME_TYPES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/webp'
])

export const isAllowedPhotoMimeType = (value: string): boolean =>
  ALLOWED_PHOTO_MIME_TYPES.has(value)

export function matchesPhotoSignature(bytes: Uint8Array, mimeType: string): boolean {
  const matches = (offset: number, signature: number[]) =>
    signature.every((byte, index) => bytes[offset + index] === byte)

  switch (mimeType) {
    case 'image/jpeg':
      return matches(0, [0xff, 0xd8, 0xff])
    case 'image/png':
      return matches(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case 'image/webp':
      return matches(0, [0x52, 0x49, 0x46, 0x46]) && matches(8, [0x57, 0x45, 0x42, 0x50])
    default:
      return false
  }
}

export type ReportField = 'userType' | 'registerNumber' | 'incidentType' | 'photo' | 'location'
export type ReportFieldErrors = Record<ReportField, string>

export const EMPTY_FIELD_ERRORS: ReportFieldErrors = {
  userType: '',
  registerNumber: '',
  incidentType: '',
  photo: '',
  location: ''
}

export interface Coordinates {
  lat: number | null
  lon: number | null
}

/**
 * True when the value is a usable coordinate component.
 *
 * IMPORTANT: this is an explicit null/undefined check, not a truthiness check.
 * `0` is a perfectly valid latitude (Equator) or longitude (Greenwich), and the
 * previous `!location.lat` guard rejected it as if the user had denied
 * permission.
 */
export const isCoordinateComponent = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

export const isLatitude = (value: unknown): value is number =>
  isCoordinateComponent(value) && value >= -90 && value <= 90

export const isLongitude = (value: unknown): value is number =>
  isCoordinateComponent(value) && value >= -180 && value <= 180

/** True only when both components are present and geographically valid. */
export const hasValidCoordinates = (coords: Partial<Coordinates> | null | undefined): boolean => {
  if (!coords) return false
  return isLatitude(coords.lat) && isLongitude(coords.lon)
}

export const isValidRegisterNumber = (value: string): boolean =>
  REGISTER_NUMBER_PATTERN.test(value.trim())

export const isValidUserType = (value: string): boolean => ALLOWED_USER_TYPES.has(value)

export const isValidIncidentType = (value: string): boolean =>
  ALLOWED_INCIDENT_TYPES.has(value)

/** Keeps only digits, capped at the expected length. */
export const sanitizeRegisterNumber = (value: string): string =>
  value.replace(/\D/g, '').slice(0, REGISTER_NUMBER_LENGTH)

export interface ReportValidationInput {
  userType: string
  registerNumber: string
  incidentType: string
  description?: string
  coordinates: Coordinates
  hasPhoto: boolean
}

export interface ReportValidationResult {
  isValid: boolean
  errors: ReportFieldErrors
}

/**
 * The one and only report validator.
 *
 * Returns every error keyed by field so the UI can highlight each control,
 * instead of the previous fail-fast style that only surfaced the first problem.
 */
export const validateReportInput = (input: ReportValidationInput): ReportValidationResult => {
  const errors: ReportFieldErrors = { ...EMPTY_FIELD_ERRORS }

  if (!isValidUserType(input.userType)) {
    errors.userType = 'Selecciona tu vínculo universitario'
  }

  const registerNumber = input.registerNumber.trim()
  if (!registerNumber) {
    errors.registerNumber = 'Ingresa tu número de registro'
  } else if (!isValidRegisterNumber(registerNumber)) {
    errors.registerNumber = `El número de registro debe tener exactamente ${REGISTER_NUMBER_LENGTH} dígitos`
  }

  if (!isValidIncidentType(input.incidentType)) {
    errors.incidentType = 'Selecciona el tipo de incidente'
  }

  if (!input.hasPhoto) {
    errors.photo = 'Debes tomar una fotografía del área afectada'
  }

  if (!hasValidCoordinates(input.coordinates)) {
    errors.location = 'Debes permitir el acceso a tu ubicación'
  }

  const isValid = (Object.keys(errors) as ReportField[]).every((field) => errors[field] === '')

  return { isValid, errors }
}
