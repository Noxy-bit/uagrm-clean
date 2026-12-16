// app/api/admin/users/route.ts
// Access management. Every method here is `superadmin`-only.
//
// GET   -> list the allowlist
// POST  -> add an email (Gmail or institutional) with a role and faculty scope
// PATCH -> change role, faculty scope or active flag
//
// Invariant: the panel can never be left without an active superadmin.

import type { NextRequest } from 'next/server'
import {
  adminError,
  adminJson,
  guardAdminApi,
  guardSuperadmin
} from '@/modules/admin/lib/api'
import { ADMIN_ROLE_OPTIONS } from '@/modules/admin/lib/catalogs'
import {
  FACULTY_CODE_PATTERN,
  FULL_NAME_MAX_LENGTH,
  isValidAdminRole,
  isValidEmail,
  isValidUuid,
  normalizeEmail,
  normalizeFullName,
  sanitizeSearchTerm
} from '@/modules/admin/lib/validation'
import { getSupabaseAdmin } from '@/modules/report/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const ADMIN_USER_COLUMNS =
  'id, email, full_name, role, faculty_scope, is_active, created_at'
const ADMIN_USERS_TABLE = 'admin_users'

type FacultyScopeResult =
  | { ok: true; value: string | null }
  | { ok: false; status: 400 | 502; error: string }

const resolveFacultyScope = async (
  supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  raw: unknown
): Promise<FacultyScopeResult> => {
  if (raw === null || raw === undefined) {
    return { ok: true, value: null }
  }

  if (typeof raw !== 'string') {
    return { ok: false, status: 400, error: 'El alcance de facultad no es válido.' }
  }

  const value = raw.trim().toUpperCase()
  if (value === '') {
    return { ok: true, value: null }
  }
  if (value === 'ALL') {
    return { ok: true, value: 'ALL' }
  }
  if (!FACULTY_CODE_PATTERN.test(value)) {
    return { ok: false, status: 400, error: 'El alcance de facultad no es válido.' }
  }

  const { data: faculty, error } = await supabase
    .from('faculties')
    .select('code')
    .eq('code', value)
    .eq('is_active', true)
    .maybeSingle()

  if (error) {
    console.error('[admin/users] faculty lookup failed:', error.message)
    return {
      ok: false,
      status: 502,
      error: 'No se pudo validar la facultad indicada.'
    }
  }

  if (!faculty) {
    return {
      ok: false,
      status: 400,
      error: 'La facultad indicada no existe o está inactiva.'
    }
  }

  return { ok: true, value }
}

export async function GET(request: NextRequest) {
  const guard = await guardAdminApi()
  if (!guard.ok) return guard.response
  const forbidden = guardSuperadmin(guard)
  if (forbidden) return forbidden

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return adminError(
      503,
      'NOT_CONFIGURED',
      'Supabase no está configurado en el servidor.'
    )
  }

  const search = sanitizeSearchTerm(request.nextUrl.searchParams.get('q') ?? '')

  let query = supabase
    .from(ADMIN_USERS_TABLE)
    .select(ADMIN_USER_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(500)

  if (search) {
    query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%`)
  }

  const { data, error } = await query

  if (error) {
    console.error('[admin/users] list failed:', error.message)
    return adminError(502, 'DATABASE_FAILED', 'No se pudo consultar la lista de accesos.')
  }

  return adminJson({ success: true, users: data ?? [] })
}

export async function POST(request: NextRequest) {
  const guard = await guardAdminApi()
  if (!guard.ok) return guard.response
  const forbidden = guardSuperadmin(guard)
  if (forbidden) return forbidden

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return adminError(400, 'INVALID_BODY', 'El cuerpo de la petición no es JSON válido.')
  }

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return adminError(400, 'INVALID_BODY', 'El cuerpo de la petición no es válido.')
  }

  const input = body as Record<string, unknown>
  const allowedKeys = new Set(['email', 'full_name', 'role', 'faculty_scope'])
  const unknownKeys = Object.keys(input).filter((key) => !allowedKeys.has(key))
  if (unknownKeys.length > 0) {
    return adminError(
      400,
      'INVALID_FIELDS',
      `Campos no permitidos: ${unknownKeys.join(', ')}.`
    )
  }

  if (typeof input.email !== 'string') {
    return adminError(400, 'INVALID_EMAIL', 'El correo es obligatorio.')
  }
  const email = normalizeEmail(input.email)
  if (!isValidEmail(email)) {
    return adminError(400, 'INVALID_EMAIL', 'El correo no tiene un formato válido.')
  }

  const role =
    input.role === undefined
      ? 'operador'
      : typeof input.role === 'string'
        ? input.role
        : ''
  if (!isValidAdminRole(role)) {
    return adminError(
      400,
      'INVALID_ROLE',
      `El rol debe ser uno de: ${ADMIN_ROLE_OPTIONS.map((option) => option.value).join(', ')}.`
    )
  }

  const fullName = normalizeFullName(input.full_name)
  if (fullName === undefined) {
    return adminError(
      400,
      'INVALID_NAME',
      `El nombre debe tener entre 2 y ${FULL_NAME_MAX_LENGTH} caracteres.`
    )
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return adminError(
      503,
      'NOT_CONFIGURED',
      'Supabase no está configurado en el servidor.'
    )
  }

  const facultyScope = await resolveFacultyScope(supabase, input.faculty_scope)
  if (!facultyScope.ok) {
    return adminError(facultyScope.status, 'INVALID_FACULTY', facultyScope.error)
  }

  const { data, error } = await supabase
    .from(ADMIN_USERS_TABLE)
    .insert({
      email,
      full_name: fullName,
      role,
      faculty_scope: facultyScope.value,
      is_active: true
    })
    .select(ADMIN_USER_COLUMNS)
    .single()

  if (error) {
    if (error.code === '23505') {
      return adminError(
        409,
        'DUPLICATE_EMAIL',
        'Ese correo ya está registrado en la lista de accesos.'
      )
    }
    console.error('[admin/users] insert failed:', error.message)
    return adminError(502, 'DATABASE_FAILED', 'No se pudo registrar el acceso.')
  }

  return adminJson({ success: true, user: data }, 201)
}

export async function PATCH(request: NextRequest) {
  const guard = await guardAdminApi()
  if (!guard.ok) return guard.response
  const forbidden = guardSuperadmin(guard)
  if (forbidden) return forbidden

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return adminError(400, 'INVALID_BODY', 'El cuerpo de la petición no es JSON válido.')
  }

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return adminError(400, 'INVALID_BODY', 'El cuerpo de la petición no es válido.')
  }

  const input = body as Record<string, unknown>
  const allowedKeys = new Set(['id', 'role', 'faculty_scope', 'is_active'])
  const unknownKeys = Object.keys(input).filter((key) => !allowedKeys.has(key))
  if (unknownKeys.length > 0) {
    return adminError(
      400,
      'INVALID_FIELDS',
      `Campos no permitidos: ${unknownKeys.join(', ')}.`
    )
  }

  if (typeof input.id !== 'string' || !isValidUuid(input.id)) {
    return adminError(400, 'INVALID_ID', 'El identificador no es válido.')
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return adminError(
      503,
      'NOT_CONFIGURED',
      'Supabase no está configurado en el servidor.'
    )
  }

  const { data: targetRow, error: readError } = await supabase
    .from(ADMIN_USERS_TABLE)
    .select('id, role, is_active')
    .eq('id', input.id)
    .maybeSingle()

  if (readError) {
    console.error('[admin/users] read failed:', readError.message)
    return adminError(502, 'DATABASE_FAILED', 'No se pudo leer el acceso.')
  }
  if (!targetRow) {
    return adminError(404, 'NOT_FOUND', 'Ese acceso no existe.')
  }

  const update: Record<string, unknown> = {}

  if ('role' in input) {
    if (typeof input.role !== 'string' || !isValidAdminRole(input.role)) {
      return adminError(400, 'INVALID_ROLE', 'El rol no es válido.')
    }
    update.role = input.role
  }

  if ('is_active' in input) {
    if (typeof input.is_active !== 'boolean') {
      return adminError(400, 'INVALID_ACTIVE', 'El estado activo debe ser booleano.')
    }
    update.is_active = input.is_active
  }

  if ('faculty_scope' in input) {
    const facultyScope = await resolveFacultyScope(supabase, input.faculty_scope)
    if (!facultyScope.ok) {
      return adminError(facultyScope.status, 'INVALID_FACULTY', facultyScope.error)
    }
    update.faculty_scope = facultyScope.value
  }

  if (Object.keys(update).length === 0) {
    return adminError(400, 'EMPTY_UPDATE', 'No hay cambios para aplicar.')
  }

  // Lockout guard: the last active superadmin cannot be demoted or disabled.
  const nextRole = (update.role as string | undefined) ?? (targetRow.role as string)
  const nextActive =
    (update.is_active as boolean | undefined) ?? (targetRow.is_active as boolean)

  if (targetRow.role === 'superadmin' && (nextRole !== 'superadmin' || !nextActive)) {
    const { count, error: countError } = await supabase
      .from(ADMIN_USERS_TABLE)
      .select('id', { count: 'exact', head: true })
      .eq('role', 'superadmin')
      .eq('is_active', true)
      .neq('id', input.id)

    if (countError) {
      console.error('[admin/users] superadmin count failed:', countError.message)
      return adminError(502, 'DATABASE_FAILED', 'No se pudo validar la operación.')
    }

    if (!count) {
      return adminError(
        409,
        'LAST_SUPERADMIN',
        'Debe quedar al menos un superadministrador activo.'
      )
    }
  }

  const { data, error } = await supabase
    .from(ADMIN_USERS_TABLE)
    .update(update)
    .eq('id', input.id)
    .select(ADMIN_USER_COLUMNS)
    .single()

  if (error) {
    console.error('[admin/users] update failed:', error.message)
    return adminError(502, 'DATABASE_FAILED', 'No se pudo actualizar el acceso.')
  }

  return adminJson({ success: true, user: data })
}
