// app/auth/callback/route.ts
// Google OAuth landing point.
//
// Exchanges the PKCE code for a Supabase session, then decides — against
// public.admin_users, never against Google — whether the visitor may enter the
// panel. Unauthorized accounts are signed out immediately so no stale session
// is left behind.

import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/modules/report/lib/supabaseAdmin'
import { createSupabaseServerClient } from '@/modules/admin/lib/supabaseServer'

export const dynamic = 'force-dynamic'

const safeNextPath = (value: string | null): string | null =>
  value && value.startsWith('/') && !value.startsWith('//') ? value : null

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const oauthError = url.searchParams.get('error')
  const next = safeNextPath(url.searchParams.get('next'))

  const toLogin = (params: Record<string, string>) => {
    const loginUrl = new URL('/login', url.origin)
    Object.entries(params).forEach(([key, value]) => loginUrl.searchParams.set(key, value))
    return NextResponse.redirect(loginUrl)
  }

  if (oauthError) {
    return toLogin({ error: 'oauth' })
  }

  if (!code) {
    return toLogin({ error: 'callback' })
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return toLogin({ error: 'config' })
  }

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
  if (exchangeError) {
    return toLogin({ error: 'callback' })
  }

  const {
    data: { user }
  } = await supabase.auth.getUser()
  const email = user?.email?.toLowerCase() ?? ''

  const adminClient = getSupabaseAdmin()
  if (!email || !adminClient) {
    await supabase.auth.signOut()
    return toLogin({ error: 'config' })
  }

  const { data: adminRow, error: lookupError } = await adminClient
    .from('admin_users')
    .select('is_active')
    .eq('email', email)
    .maybeSingle()

  if (lookupError) {
    await supabase.auth.signOut()
    return toLogin({ error: 'unavailable' })
  }

  if (!adminRow || !adminRow.is_active) {
    await supabase.auth.signOut()
    return toLogin({ error: 'unauthorized' })
  }

  return NextResponse.redirect(new URL(next ?? '/admin', url.origin))
}
