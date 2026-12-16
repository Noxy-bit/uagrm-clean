// modules/admin/lib/scope.ts
// Pure faculty-scope rules shared by the admin API and the UI.
// Kept free of Next.js/Supabase imports so it can be unit-tested directly.

export interface AdminScope {
  role: string
  faculty_scope: string | null
}

/** `superadmin` or a global faculty scope (`null` / `'ALL'`) sees everything. */
export const hasGlobalScope = (admin: AdminScope): boolean =>
  admin.role === 'superadmin' ||
  admin.faculty_scope === null ||
  admin.faculty_scope === 'ALL'

/**
 * Defense in depth on top of the `reports_admin_select` RLS policy: a scoped
 * authority can only reach reports of its own faculty. Unclassified reports
 * (faculty_code null) are visible only to global scopes.
 */
export const canAccessFaculty = (
  admin: AdminScope,
  facultyCode: string | null
): boolean =>
  hasGlobalScope(admin) ||
  (facultyCode !== null && facultyCode === admin.faculty_scope)

/**
 * Base capability for editing report faculty assignments. A global `autoridad`
 * intentionally does not gain assignment powers: only a faculty-scoped one may
 * classify into its own faculty, while unrestricted reassignment belongs to
 * `superadmin`.
 */
export const canManageFacultyAssignments = (admin: AdminScope): boolean =>
  admin.role === 'superadmin' ||
  (admin.role === 'autoridad' &&
    admin.faculty_scope !== null &&
    admin.faculty_scope !== 'ALL')

/** Whether this admin may assign exactly `facultyCode` to a report. */
export const canAssignFaculty = (
  admin: AdminScope,
  facultyCode: string
): boolean => {
  if (!canManageFacultyAssignments(admin)) return false
  if (admin.role === 'superadmin') return true
  return admin.faculty_scope === facultyCode
}

/** Only a superadmin may move a report back to the unclassified state. */
export const canClearFacultyAssignment = (admin: AdminScope): boolean =>
  admin.role === 'superadmin'
