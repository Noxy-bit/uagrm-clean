// app/auth/signout/route.ts
// POST-only sign out so a link/crawler can never end a session by accident.

import { NextResponse, type NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/modules/admin/lib/supabaseServer'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  if (supabase) {
    await supabase.auth.signOut()
  }

  return NextResponse.redirect(new URL('/login', request.url), { status: 303 })
}
