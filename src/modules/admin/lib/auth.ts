// modules/admin/lib/auth.ts
// Authoritative admin authorization.
//
// The identity provider only proves *who* signed in; whether that person may
// use the panel is decided exclusively by an active row in `public.admin_users`
// looked up by the email of the validated Supabase session. The same helper
// guards server components and every /api/admin route.

import { redirect } from 'next/navigation'
import { getSupabaseAdmin } from '@/modules/report/lib/supabaseAdmin'
import type { AdminRole } from './catalogs'
import { createSupabaseServerClient } from './supabaseServer'

if (typeof window !== 'undefined') {
  throw new Error('admin auth helpers must never be imported from client-side code')
}

export interface AdminUser {
  id: string
  email: string
  full_name: string | null
  role: AdminRole
  faculty_scope: string | null
  is_active: boolean
  created_at: string
}

export type AdminSessionResult =
  | { ok: true; admin: AdminUser }
  | {
      ok: false
      status: 401 | 403 | 503
      reason:
        | 'unauthenticated'
        | 'unauthorized'
        | 'inactive'
        | 'not_configured'
        | 'lookup_failed'
    }

const ADMIN_COLUMNS =
  'id, email, full_name, role, faculty_scope, is_active, created_at'

export async function getAdminSession(): Promise<AdminSessionResult> {
  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return { ok: false, status: 503, reason: 'not_configured' }
  }

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser()

  if (authError || !user?.email) {
    return { ok: false, status: 401, reason: 'unauthenticated' }
  }

  const adminClient = getSupabaseAdmin()
  if (!adminClient) {
    return { ok: false, status: 503, reason: 'not_configured' }
  }

  const { data, error } = await adminClient
    .from('admin_users')
    .select(ADMIN_COLUMNS)
    .eq('email', user.email.toLowerCase())
    .maybeSingle()

  if (error) {
    console.error('[admin/auth] admin_users lookup failed:', error.message)
    return { ok: false, status: 503, reason: 'lookup_failed' }
  }

  if (!data) {
    return { ok: false, status: 403, reason: 'unauthorized' }
  }

  if (!data.is_active) {
    return { ok: false, status: 403, reason: 'inactive' }
  }

  return { ok: true, admin: data as AdminUser }
}

/**
 * Server-component guard. Every /admin page and layout calls it before
 * rendering anything; unauthorized visitors are sent back to /login with a
 * message that explains exactly why.
 */
export async function requireAdminPage(): Promise<AdminUser> {
  const result = await getAdminSession()

  if (!result.ok) {
    switch (result.reason) {
      case 'unauthenticated':
        redirect('/login?next=/admin')
      case 'inactive':
        redirect('/login?error=inactive')
      case 'not_configured':
        redirect('/login?error=config')
      case 'unauthorized':
        redirect('/login?error=unauthorized')
      default:
        redirect('/login?error=unavailable')
    }
  }

  return result.admin
}

/** `superadmin` or a global faculty scope (`null` / `'ALL'`) sees everything. */
export const hasGlobalScope = (
  admin: Pick<AdminUser, 'role' | 'faculty_scope'>
): boolean =>
  admin.role === 'superadmin' ||
  admin.faculty_scope === null ||
  admin.faculty_scope === 'ALL'

/**
 * Defense in depth on top of the `reports_admin_select` RLS policy: a scoped
 * authority can only reach reports of its own faculty. Unclassified reports
 * (faculty_code null) are visible only to global scopes.
 */
export const canAccessFaculty = (
  admin: Pick<AdminUser, 'role' | 'faculty_scope'>,
  facultyCode: string | null
): boolean =>
  hasGlobalScope(admin) ||
  (facultyCode !== null && facultyCode === admin.faculty_scope)
