// modules/admin/lib/validation.ts
// Validation contract for the admin API.
// No React, no DOM, no Next.js imports: it runs in either runtime.

import {
  ALLOWED_ADMIN_ROLES,
  ALLOWED_REPORT_STATUSES,
  STATUS_TRANSITIONS,
  statusRequiresResolutionNote
} from './catalogs'

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const FACULTY_CODE_PATTERN = /^[A-Z]{2,12}$/

export const ZONE_MAX_LENGTH = 80
export const RESOLUTION_NOTE_MAX_LENGTH = 1000
export const FULL_NAME_MAX_LENGTH = 120
export const SEARCH_MAX_LENGTH = 100

export const PAGE_SIZE_DEFAULT = 20
export const PAGE_SIZE_MAX = 100

export const isValidUuid = (value: string): boolean => UUID_PATTERN.test(value)

export const normalizeEmail = (value: string): string => value.trim().toLowerCase()

export const isValidEmail = (value: string): boolean =>
  value.length <= 254 && EMAIL_PATTERN.test(value)

export const isValidAdminRole = (value: string): boolean =>
  ALLOWED_ADMIN_ROLES.has(value)

export const isValidReportStatus = (value: string): boolean =>
  ALLOWED_REPORT_STATUSES.has(value)

export const isTransitionAllowed = (from: string, to: string): boolean =>
  (STATUS_TRANSITIONS[from] ?? []).includes(to)

/** Closed reports must never end up with an empty resolution audit note. */
export const hasRequiredResolutionNote = (
  status: string,
  note: string | null | undefined
): boolean =>
  !statusRequiresResolutionNote(status) ||
  (typeof note === 'string' && note.trim().length > 0)

/**
 * Strips everything that could alter a PostgREST `or()` filter and caps the
 * length. Keeps letters (accents included), digits, spaces and dashes so
 * ticket codes, names and zones remain searchable.
 */
export const sanitizeSearchTerm = (value: string): string =>
  value
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, SEARCH_MAX_LENGTH)

/** Positive integer from a query string, clamped to [min, max]. */
export const parsePositiveInt = (
  value: string | null,
  fallback: number,
  min: number,
  max: number
): number => {
  const parsed = Number.parseInt(value ?? '', 10)
  if (!Number.isFinite(parsed) || parsed < min) return fallback
  return Math.min(parsed, max)
}

/**
 * Trims an optional resolution note. Returns `undefined` when the value is
 * unusable (wrong type or too long) so the caller can answer 400.
 */
export const normalizeResolutionNote = (
  value: unknown
): string | null | undefined => {
  if (value === null) return null
  if (typeof value !== 'string') return undefined
  const note = value.trim()
  if (note.length > RESOLUTION_NOTE_MAX_LENGTH) return undefined
  return note === '' ? null : note
}

/** Trims an optional zone. Returns `undefined` when invalid. */
export const normalizeZone = (value: unknown): string | null | undefined => {
  if (value === null) return null
  if (typeof value !== 'string') return undefined
  const zone = value.trim()
  if (zone.length > ZONE_MAX_LENGTH) return undefined
  return zone === '' ? null : zone
}

/** Trims an optional full name. Returns `undefined` when invalid. */
export const normalizeFullName = (
  value: unknown
): string | null | undefined => {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string') return undefined
  const name = value.trim()
  if (name === '') return null
  if (name.length < 2 || name.length > FULL_NAME_MAX_LENGTH) return undefined
  return name
}
