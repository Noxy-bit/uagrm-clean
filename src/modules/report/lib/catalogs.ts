// modules/report/lib/catalogs.ts
// Single source of truth for the report catalogs.
// Imported by both the client form (labels) and the API route (server-side
// whitelisting), so the two can never drift apart.

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export const USER_TYPES: readonly SelectOption[] = [
  { value: '', label: 'Selecciona tu perfil', disabled: true },
  { value: 'student', label: '🎓 Estudiante' },
  { value: 'teacher', label: '👨‍🏫 Docente' },
  { value: 'admin', label: '👔 Administrativo' }
]

export const INCIDENT_TYPES: readonly SelectOption[] = [
  { value: '', label: 'Selecciona el tipo de problema', disabled: true },
  { value: 'waste', label: '🗑️ Residuos Sólidos' },
  { value: 'bathroom', label: '🚽 Baños / Sanitarios' },
  { value: 'lighting', label: '💡 Iluminación' },
  { value: 'furniture', label: '🪑 Mobiliario Dañado' },
  { value: 'other', label: '📌 Otros' }
]

const toValueSet = (options: readonly SelectOption[]): ReadonlySet<string> =>
  new Set(options.filter((option) => !option.disabled).map((option) => option.value))

/** Values accepted by the server. Excludes the disabled placeholder. */
export const ALLOWED_USER_TYPES: ReadonlySet<string> = toValueSet(USER_TYPES)
export const ALLOWED_INCIDENT_TYPES: ReadonlySet<string> = toValueSet(INCIDENT_TYPES)
