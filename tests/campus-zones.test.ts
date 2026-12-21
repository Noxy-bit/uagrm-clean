import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import {
  CAMPUS_MATCH_RADIUS_METERS,
  distanceMeters,
  findCampusZoneByLabel,
  findNearestCampusZone,
  resolveReportZone,
  UAGRM_CAMPUS_ZONES
} from '../src/modules/report/lib/campusZones'

test('distanceMeters implements the Haversine great-circle distance', () => {
  assert.equal(distanceMeters(-17.776258, -63.195067, -17.776258, -63.195067), 0)

  const oneMilliDegreeLatitude = distanceMeters(-17.776, -63.195, -17.775, -63.195)
  assert.ok(
    Math.abs(oneMilliDegreeLatitude - 111.195) < 0.5,
    `expected ~111.195 m, got ${oneMilliDegreeLatitude}`
  )

  const forward = distanceMeters(-17.776, -63.195, -17.775, -63.194)
  const backward = distanceMeters(-17.775, -63.194, -17.776, -63.195)
  assert.ok(Math.abs(forward - backward) < 0.000001)
})

test('findNearestCampusZone resolves the pilot module and rejects remote GPS points', () => {
  const ficct = UAGRM_CAMPUS_ZONES.find((zone) => zone.id === 'modulo-236-ficct')
  assert.ok(ficct)

  const onCampus = findNearestCampusZone(ficct.latitude, ficct.longitude)
  assert.equal(onCampus.zone.id, 'modulo-236-ficct')
  assert.equal(onCampus.distanceMeters, 0)
  assert.equal(onCampus.isWithinCampus, true)

  const remote = findNearestCampusZone(-16.5, -68.15)
  assert.equal(remote.isWithinCampus, false)
  assert.ok(remote.distanceMeters > CAMPUS_MATCH_RADIUS_METERS)
})

test('zone lookup accepts exact full labels, short labels and ids only', () => {
  const zone = UAGRM_CAMPUS_ZONES[0]
  assert.equal(findCampusZoneByLabel(zone.label)?.id, zone.id)
  assert.equal(findCampusZoneByLabel(zone.shortLabel)?.id, zone.id)
  assert.equal(findCampusZoneByLabel(zone.id)?.id, zone.id)
  assert.equal(findCampusZoneByLabel(' zona inexistente '), undefined)
  assert.equal(findCampusZoneByLabel(''), undefined)
})

test('report zone follows GPS refreshes unless a zone was selected manually', () => {
  const [first, second] = UAGRM_CAMPUS_ZONES
  const firstFix = { lat: first.latitude, lon: first.longitude }
  const secondFix = { lat: second.latitude, lon: second.longitude }
  const remoteFix = { lat: -16.5, lon: -68.15 }

  assert.notEqual(first.facultyCode, second.facultyCode)
  assert.equal(resolveReportZone('', firstFix), first.label)
  assert.equal(resolveReportZone('', secondFix), second.label)
  assert.equal(resolveReportZone('', remoteFix), '')
  assert.equal(resolveReportZone(first.label, secondFix), first.label)
  assert.equal(resolveReportZone(first.label, remoteFix), first.label)
})

test('zone catalog has unique ids and valid WGS84 coordinates', () => {
  const ids = new Set<string>()
  const labels = new Set<string>()

  for (const zone of UAGRM_CAMPUS_ZONES) {
    assert.equal(ids.has(zone.id), false, `duplicate zone id ${zone.id}`)
    assert.equal(labels.has(zone.label), false, `duplicate zone label ${zone.label}`)
    ids.add(zone.id)
    labels.add(zone.label)
    assert.ok(zone.latitude >= -90 && zone.latitude <= 90, zone.id)
    assert.ok(zone.longitude >= -180 && zone.longitude <= 180, zone.id)
  }
})

test('every facultyCode returned by campusZones exists exactly in the schema seed', () => {
  const schema = readFileSync('supabase/schema.sql', 'utf8')
  const seedMatch = schema.match(
    /insert into public\.faculties \(code, name\) values([\s\S]*?)\n\s*on conflict \(code\) do nothing;/
  )
  assert.ok(seedMatch, 'public.faculties seed block not found in supabase/schema.sql')

  const seededCodes = new Set(
    [...seedMatch[1].matchAll(/\('([A-Z]{2,12})'\s*,/g)].map((match) => match[1])
  )
  assert.ok(seededCodes.size >= 10, 'the faculty seed should contain the UAGRM catalog')

  const catalogCodes = new Set(
    UAGRM_CAMPUS_ZONES.map((zone) => zone.facultyCode).filter(
      (code): code is string => code !== null
    )
  )

  assert.deepEqual(
    [...catalogCodes].sort(),
    ['FCEAF', 'FCET', 'FCH', 'FCJPS', 'FICCT', 'FMVZ', 'FP'].sort()
  )

  for (const code of catalogCodes) {
    assert.equal(
      seededCodes.has(code),
      true,
      `${code} is returned by campusZones but missing from public.faculties`
    )
  }
})
