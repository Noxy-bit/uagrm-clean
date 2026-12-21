// modules/report/lib/campusZones.ts
// Real geographic catalog of UAGRM Ciudad Universitaria zones and modules
// (Santa Cruz de la Sierra, Bolivia), verified against OpenStreetMap data.
//
// Pure TypeScript module: no React, DOM, or Next.js imports so it runs in
// both browser (nearest-zone suggestion) and Node.js Route Handlers.

export interface CampusZone {
  id: string
  label: string
  shortLabel: string
  facultyCode: string | null
  facultyLabel: string
  latitude: number
  longitude: number
  isPilotFocus?: boolean
}

/** Geographic center of Ciudad Universitaria UAGRM (Av. Busch, Santa Cruz). */
export const UAGRM_CAMPUS_CENTER = {
  latitude: -17.7759,
  longitude: -63.1951
} as const

/** Maximum distance (meters) from any cataloged building to consider GPS "on campus". */
export const CAMPUS_MATCH_RADIUS_METERS = 650

export const UAGRM_CAMPUS_ZONES: readonly CampusZone[] = [
  {
    id: 'modulo-236-ficct',
    label: 'Módulo 236 — FICCT',
    shortLabel: 'Módulo 236 (FICCT)',
    facultyCode: 'FICCT',
    facultyLabel: 'Facultad de Ing. en Cs. de la Computación y Telecomunicaciones',
    latitude: -17.776258,
    longitude: -63.195067,
    isPilotFocus: true
  },
  {
    id: 'modulo-224',
    label: 'Módulo 224 — Tecnología',
    shortLabel: 'Módulo 224',
    facultyCode: 'FCET',
    facultyLabel: 'Facultad de Ciencias Exactas y Tecnología',
    latitude: -17.775462,
    longitude: -63.194472,
    isPilotFocus: true
  },
  {
    id: 'modulo-212',
    label: 'Módulo 212 — Politécnica',
    shortLabel: 'Módulo 212',
    facultyCode: 'FP',
    facultyLabel: 'Facultad Politécnica',
    latitude: -17.775505,
    longitude: -63.194183,
    isPilotFocus: true
  },
  {
    id: 'biblioteca',
    label: 'Biblioteca Central / Tecnología',
    shortLabel: 'Biblioteca',
    facultyCode: 'FCET',
    facultyLabel: 'Área académica compartida — Ciudad Universitaria',
    latitude: -17.775161,
    longitude: -63.195115,
    isPilotFocus: true
  },
  {
    id: 'comedor',
    label: 'Comedor Universitario',
    shortLabel: 'Comedor',
    facultyCode: null,
    facultyLabel: 'Bienestar Estudiantil (DUBS)',
    latitude: -17.7756,
    longitude: -63.198638,
    isPilotFocus: true
  },
  {
    id: 'campus-central',
    label: 'Campus Central / Rectorado',
    shortLabel: 'Campus Central',
    facultyCode: null,
    facultyLabel: 'Administración Central UAGRM',
    latitude: -17.775388,
    longitude: -63.192085,
    isPilotFocus: true
  },
  {
    id: 'modulo-234',
    label: 'Módulo 234 — Tecnología',
    shortLabel: 'Módulo 234',
    facultyCode: 'FCET',
    facultyLabel: 'Facultad de Ciencias Exactas y Tecnología',
    latitude: -17.775108,
    longitude: -63.195061
  },
  {
    id: 'modulo-246',
    label: 'Módulo 246 — Aulas Generales',
    shortLabel: 'Módulo 246',
    facultyCode: null,
    facultyLabel: 'Ciudad Universitaria',
    latitude: -17.776753,
    longitude: -63.195785
  },
  {
    id: 'facultad-contaduria',
    label: 'Facultad de Contaduría (FCEAF)',
    shortLabel: 'Contaduría (FCEAF)',
    facultyCode: 'FCEAF',
    facultyLabel: 'Facultad de Ciencias Económicas, Adm. y Financieras',
    latitude: -17.77655,
    longitude: -63.194092
  },
  {
    id: 'facultad-humanidades',
    label: 'Facultad de Humanidades (FCH)',
    shortLabel: 'Humanidades (FCH)',
    facultyCode: 'FCH',
    facultyLabel: 'Facultad de Ciencias Humanas',
    latitude: -17.775036,
    longitude: -63.196837
  },
  {
    id: 'facultad-juridicas',
    label: 'Facultad de Cs. Jurídicas (FCJPS)',
    shortLabel: 'Jurídicas (FCJPS)',
    facultyCode: 'FCJPS',
    facultyLabel: 'Facultad de Ciencias Jurídicas, Políticas y Sociales',
    latitude: -17.776025,
    longitude: -63.19823
  },
  {
    id: 'facultad-veterinaria',
    label: 'Facultad de Veterinaria (FMVZ)',
    shortLabel: 'Veterinaria (FMVZ)',
    facultyCode: 'FMVZ',
    facultyLabel: 'Facultad de Medicina Veterinaria y Zootecnia',
    latitude: -17.776803,
    longitude: -63.194836
  }
]

const EARTH_RADIUS_METERS = 6_371_000

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180

/** Great-circle distance in meters between two WGS84 coordinates. */
export const distanceMeters = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS_METERS * c
}

export interface NearestZoneMatch {
  zone: CampusZone
  distanceMeters: number
  isWithinCampus: boolean
}

/**
 * Finds the closest cataloged UAGRM zone for a GPS coordinate pair.
 * `isWithinCampus` is true when the point lies within `CAMPUS_MATCH_RADIUS_METERS`
 * of that building, avoiding false tagging when testing remotely.
 */
export const findNearestCampusZone = (
  latitude: number,
  longitude: number
): NearestZoneMatch => {
  let closest = UAGRM_CAMPUS_ZONES[0]
  let minDistance = distanceMeters(
    latitude,
    longitude,
    closest.latitude,
    closest.longitude
  )

  for (let i = 1; i < UAGRM_CAMPUS_ZONES.length; i += 1) {
    const candidate = UAGRM_CAMPUS_ZONES[i]
    const dist = distanceMeters(
      latitude,
      longitude,
      candidate.latitude,
      candidate.longitude
    )
    if (dist < minDistance) {
      minDistance = dist
      closest = candidate
    }
  }

  return {
    zone: closest,
    distanceMeters: Math.round(minDistance),
    isWithinCampus: minDistance <= CAMPUS_MATCH_RADIUS_METERS
  }
}

export const resolveReportZone = (
  manualZone: string,
  { lat, lon }: { lat: number | null; lon: number | null }
): string => {
  if (manualZone || lat === null || lon === null) return manualZone
  const match = findNearestCampusZone(lat, lon)
  return match.isWithinCampus ? match.zone.label : ''
}

export const findCampusZoneByLabel = (label: string): CampusZone | undefined => {
  const normalized = label.trim().toLowerCase()
  if (!normalized) return undefined
  return UAGRM_CAMPUS_ZONES.find(
    (zone) =>
      zone.label.toLowerCase() === normalized ||
      zone.shortLabel.toLowerCase() === normalized ||
      zone.id.toLowerCase() === normalized
  )
}
