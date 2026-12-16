// modules/report/lib/catalogs.ts
// Single source of truth for the report catalogs.
// Imported by both the client form (labels) and the API route (server-side
// whitelisting), so the two can never drift apart.

export interface SelectOption {
  value: string
  label: string
  shortLabel?: string
  hint?: string
  disabled?: boolean
}

export const USER_TYPES: readonly SelectOption[] = [
  { value: '', label: 'Selecciona tu perfil', disabled: true },
  { value: 'student', label: '🎓 Estudiante', shortLabel: 'Estudiante' },
  { value: 'teacher', label: '👨‍🏫 Docente', shortLabel: 'Docente' },
  { value: 'admin', label: '👔 Administrativo', shortLabel: 'Administrativo' }
]

export const INCIDENT_TYPES: readonly SelectOption[] = [
  { value: '', label: 'Selecciona el tipo de problema', disabled: true },
  {
    value: 'waste',
    label: '🗑️ Residuos Sólidos',
    shortLabel: 'Basura',
    hint: 'Basureros o pasillos'
  },
  {
    value: 'bathroom',
    label: '🚽 Baños / Sanitarios',
    shortLabel: 'Baños',
    hint: 'Sin agua o sucios'
  },
  {
    value: 'lighting',
    label: '💡 Iluminación',
    shortLabel: 'Iluminación',
    hint: 'Focos o zonas oscuras'
  },
  {
    value: 'furniture',
    label: '🪑 Mobiliario Dañado',
    shortLabel: 'Mobiliario',
    hint: 'Pupitres, sillas o pizarras'
  },
  {
    value: 'electrical',
    label: '⚡ Equipos / Eléctrico',
    shortLabel: 'Equipos / Eléctrico',
    hint: 'Aires, enchufes, proyectores'
  },
  {
    value: 'other',
    label: '📌 Otros',
    shortLabel: 'Otro',
    hint: 'Otro problema del campus'
  }
]

const toValueSet = (options: readonly SelectOption[]): ReadonlySet<string> =>
  new Set(options.filter((option) => !option.disabled).map((option) => option.value))

/** Values accepted by the server. Excludes the disabled placeholder. */
export const ALLOWED_USER_TYPES: ReadonlySet<string> = toValueSet(USER_TYPES)
export const ALLOWED_INCIDENT_TYPES: ReadonlySet<string> = toValueSet(INCIDENT_TYPES)

/** Ticket code contract shared with `supabase/schema.sql`. */
export const TICKET_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTVWXYZ'
export const TICKET_CODE_PATTERN = /^UAGRM-[2-9A-HJ-NP-TV-Z]{4}$/
