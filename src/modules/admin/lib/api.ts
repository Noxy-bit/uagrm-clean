// modules/admin/lib/api.ts
// Shared response helpers for every /api/admin route.
//
// All admin responses carry `Cache-Control: no-store`: they contain personal
// data and evidence URLs that must never land in a shared cache.

import { NextResponse } from 'next/server'
import { getAdminSession, type AdminUser } from './auth'

const AUTH_ERRORS: Record<
  'unauthenticated' | 'unauthorized' | 'inactive' | 'not_configured' | 'lookup_failed',
  { code: string; message: string }
> = {
  unauthenticated: {
    code: 'UNAUTHENTICATED',
    message: 'Inicia sesión para continuar.'
  },
  unauthorized: {
    code: 'UNAUTHORIZED',
    message: 'Tu correo no está autorizado para el panel.'
  },
  inactive: {
    code: 'INACTIVE',
    message: 'Tu acceso al panel está desactivado.'
  },
  not_configured: {
    code: 'NOT_CONFIGURED',
    message: 'Supabase no está configurado en el servidor.'
  },
  lookup_failed: {
    code: 'UNAVAILABLE',
    message: 'No pudimos validar tu acceso. Intenta de nuevo.'
  }
}

const NO_STORE = { 'Cache-Control': 'no-store' }

export const adminJson = (body: unknown, status = 200): NextResponse =>
  NextResponse.json(body, { status, headers: NO_STORE })

export const adminError = (
  status: number,
  code: string,
  error: string
): NextResponse =>
  NextResponse.json({ success: false, code, error }, { status, headers: NO_STORE })

export type AdminApiGuard =
  | { ok: true; admin: AdminUser }
  | { ok: false; response: NextResponse }

/**
 * Authoritative guard for Route Handlers. Returns the admin row on success or
 * a ready-to-return error response.
 */
export async function guardAdminApi(): Promise<AdminApiGuard> {
  const result = await getAdminSession()

  if (result.ok) {
    return { ok: true, admin: result.admin }
  }

  const { code, message } = AUTH_ERRORS[result.reason]
  return {
    ok: false,
    response: adminError(result.status, code, message)
  }
}

/** True only for `superadmin`; used by the access-management endpoints. */
export const guardSuperadmin = (
  guard: Extract<AdminApiGuard, { ok: true }>
): NextResponse | null =>
  guard.admin.role === 'superadmin'
    ? null
    : adminError(
        403,
        'FORBIDDEN',
        'Solo un superadministrador puede gestionar los accesos.'
      )
