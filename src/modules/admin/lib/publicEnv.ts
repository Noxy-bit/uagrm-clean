// modules/admin/lib/publicEnv.ts
// Resolves the *public* Supabase credentials (URL + anon key).
//
// Public config is safe to ship to the browser: the anon key only grants what
// Row Level Security allows. The service role key is intentionally NOT read
// here so this module can be imported from client components.

export interface PublicSupabaseConfig {
  url: string
  anonKey: string
}

export const resolvePublicSupabaseConfig = (): PublicSupabaseConfig | null => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    return null
  }

  return { url, anonKey }
}
