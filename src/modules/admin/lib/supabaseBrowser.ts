// modules/admin/lib/supabaseBrowser.ts
// Browser Supabase client used only to start the Google OAuth flow.
//
// It is created lazily (not at module scope) so that `npm run build` succeeds
// in environments where the public Supabase env vars are not configured yet.

import { createBrowserClient } from '@supabase/ssr'
import { resolvePublicSupabaseConfig } from './publicEnv'

export function getSupabaseBrowserClient() {
  const config = resolvePublicSupabaseConfig()
  if (!config) {
    return null
  }

  return createBrowserClient(config.url, config.anonKey)
}
