import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import {
  ALLOWED_INCIDENT_TYPES,
  TICKET_CODE_ALPHABET,
  TICKET_CODE_PATTERN
} from '../src/modules/report/lib/catalogs'
import {
  ALLOWED_PHOTO_MIME_TYPES,
  DESCRIPTION_MAX_LENGTH,
  hasValidCoordinates,
  isAllowedPhotoMimeType,
  isValidIncidentType,
  isValidRegisterNumber,
  matchesPhotoSignature,
  sanitizeRegisterNumber,
  validateReportInput
} from '../src/modules/report/lib/validators'

const validInput = {
  userType: 'student',
  registerNumber: '226037215',
  incidentType: 'waste',
  description: 'Residuos acumulados junto al pasillo.',
  coordinates: { lat: -17.776258, lon: -63.195067 },
  hasPhoto: true
}

test('validateReportInput accepts a complete valid report', () => {
  const result = validateReportInput(validInput)

  assert.equal(result.isValid, true)
  assert.deepEqual(result.errors, {
    userType: '',
    registerNumber: '',
    incidentType: '',
    photo: '',
    location: ''
  })
})

test('incident_type catalog includes electrical and matches schema constraint', () => {
  assert.equal(isValidIncidentType('electrical'), true)
  assert.equal(
    validateReportInput({ ...validInput, incidentType: 'electrical' }).isValid,
    true
  )

  const schema = readFileSync('supabase/schema.sql', 'utf8')
  const match = schema.match(
    /constraint reports_incident_type_check\s+check\s*\(\s*incident_type in \(([^)]+)\)/i
  )
  assert.ok(match, 'reports_incident_type_check not found in supabase/schema.sql')

  const schemaValues = [...match[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
  assert.deepEqual(schemaValues.sort(), [...ALLOWED_INCIDENT_TYPES].sort())
})

test('ticket code alphabet excludes U and every character satisfies the schema regex', () => {
  const schema = readFileSync('supabase/schema.sql', 'utf8')
  const alphabetMatch = schema.match(
    /alphabet constant text := '([A-Z0-9]+)'/
  )
  assert.ok(alphabetMatch, 'alphabet constant not found in supabase/schema.sql')

  const sqlAlphabet = alphabetMatch[1]
  assert.equal(sqlAlphabet, TICKET_CODE_ALPHABET)
  assert.equal(sqlAlphabet.length, 31)
  assert.equal(sqlAlphabet.includes('U'), false)

  const checkMatch = schema.match(
    /reports_ticket_code_format_check[\s\S]*?ticket_code ~ '([^']+)'/
  )
  assert.ok(checkMatch, 'reports_ticket_code_format_check not found in supabase/schema.sql')
  const sqlRegex = new RegExp(checkMatch[1])

  for (const ch of sqlAlphabet) {
    const sample = `UAGRM-${ch.repeat(4)}`
    assert.equal(
      TICKET_CODE_PATTERN.test(sample),
      true,
      `Character ${ch} failed client TICKET_CODE_PATTERN`
    )
    assert.equal(
      sqlRegex.test(sample),
      true,
      `Character ${ch} failed SQL reports_ticket_code_format_check`
    )
  }
})

test('coordinate zero is valid and does not look like a missing permission', () => {
  assert.equal(hasValidCoordinates({ lat: 0, lon: 0 }), true)
  assert.equal(
    validateReportInput({
      ...validInput,
      coordinates: { lat: 0, lon: 0 }
    }).isValid,
    true
  )
})

test('validateReportInput returns all field errors instead of failing fast', () => {
  const result = validateReportInput({
    userType: '',
    registerNumber: '123',
    incidentType: 'invalid',
    coordinates: { lat: null, lon: null },
    hasPhoto: false
  })

  assert.equal(result.isValid, false)
  assert.notEqual(result.errors.userType, '')
  assert.notEqual(result.errors.registerNumber, '')
  assert.notEqual(result.errors.incidentType, '')
  assert.notEqual(result.errors.photo, '')
  assert.notEqual(result.errors.location, '')
})

test('geographic bounds reject impossible coordinates', () => {
  assert.equal(hasValidCoordinates({ lat: -90, lon: 180 }), true)
  assert.equal(hasValidCoordinates({ lat: 90, lon: -180 }), true)
  assert.equal(hasValidCoordinates({ lat: 90.0001, lon: 0 }), false)
  assert.equal(hasValidCoordinates({ lat: 0, lon: -180.0001 }), false)
  assert.equal(hasValidCoordinates({ lat: Number.NaN, lon: 0 }), false)
})

test('registration numbers require exactly nine digits', () => {
  assert.equal(isValidRegisterNumber('226037215'), true)
  assert.equal(isValidRegisterNumber('22603721'), false)
  assert.equal(isValidRegisterNumber('2260372150'), false)
  assert.equal(isValidRegisterNumber('22603721A'), false)
  assert.equal(sanitizeRegisterNumber('abc226037215999'), '226037215')
})

test('photo MIME whitelist matches the database and Storage contract', () => {
  assert.deepEqual(
    [...ALLOWED_PHOTO_MIME_TYPES].sort(),
    ['image/jpeg', 'image/png', 'image/webp']
  )
  assert.equal(isAllowedPhotoMimeType('image/jpeg'), true)
  assert.equal(isAllowedPhotoMimeType('image/png'), true)
  assert.equal(isAllowedPhotoMimeType('image/webp'), true)
  assert.equal(isAllowedPhotoMimeType('image/gif'), false)
  assert.equal(isAllowedPhotoMimeType('image/svg+xml'), false)
  assert.equal(isAllowedPhotoMimeType('application/pdf'), false)
})

test('description limit is the shared 500-character contract', () => {
  assert.equal(DESCRIPTION_MAX_LENGTH, 500)
})

test('photo content must match its declared JPEG, PNG or WebP signature', () => {
  const jpeg = Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)
  const png = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10)
  const webp = Buffer.from('RIFF0000WEBP')
  assert.equal(matchesPhotoSignature(jpeg, 'image/jpeg'), true)
  assert.equal(matchesPhotoSignature(png, 'image/png'), true)
  assert.equal(matchesPhotoSignature(webp, 'image/webp'), true)
  assert.equal(matchesPhotoSignature(png, 'image/jpeg'), false)
  assert.equal(matchesPhotoSignature(webp.subarray(0, 8), 'image/webp'), false)
  assert.equal(matchesPhotoSignature(Buffer.from('not an image'), 'image/png'), false)
})
