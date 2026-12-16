// modules/admin/lib/supabaseServer.ts
// Server-side Supabase client bound to the request/response cookie jar.
//
// Used by the OAuth callback and by the admin API guards. When the environment
// is not configured it returns `null`: callers must fail loudly (503), never
// silently treat the request as authorized.

import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { resolvePublicSupabaseConfig } from './publicEnv'

if (typeof window !== 'undefined') {
  throw new Error('supabaseServer must never be imported from client-side code')
}

export async function createSupabaseServerClient() {
  const config = resolvePublicSupabaseConfig()
  if (!config) {
    return null
  }

  const cookieStore = await cookies()

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Session refresh is handled by src/proxy.ts, so dropping the
          // write here is safe.
        }
      }
    }
  })
}
