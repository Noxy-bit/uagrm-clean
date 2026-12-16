import assert from 'node:assert/strict'
import test from 'node:test'

import {
  ALLOWED_PHOTO_MIME_TYPES,
  DESCRIPTION_MAX_LENGTH,
  hasValidCoordinates,
  isAllowedPhotoMimeType,
  isValidRegisterNumber,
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
