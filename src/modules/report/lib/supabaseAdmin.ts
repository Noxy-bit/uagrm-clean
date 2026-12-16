// modules/report/lib/supabaseAdmin.ts
// Server-only Supabase client.
//
// SECURITY: this module reads the service role key, which bypasses Row Level
// Security. It must only be imported from Route Handlers or other server code.
// `server-only` makes an accidental client import fail at build time; the guard
// below remains as a runtime defense in non-Next execution contexts.

import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

if (typeof window !== 'undefined') {
  throw new Error('supabaseAdmin must never be imported from client-side code')
}

const resolveUrl = (): string | undefined =>
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL

/**
 * Returns a service-role client, or `null` when the environment is not
 * configured yet. Callers must treat `null` as "persistence unavailable" and
 * fail loudly — never as "silently drop the data".
 */
export const getSupabaseAdmin = (): SupabaseClient | null => {
  const url = resolveUrl()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    return null
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

/** Public URL + anon key only. Safe for read-only liveness checks. */
export const getSupabasePublicConfig = (): { url: string; anonKey: string } | null => {
  const url = resolveUrl()
  const anonKey = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) return null
  return { url, anonKey }
}

export const REPORTS_BUCKET = process.env.SUPABASE_REPORTS_BUCKET ?? 'reports'
export const REPORTS_TABLE = process.env.SUPABASE_REPORTS_TABLE ?? 'reports'
