// src/proxy.ts
// Next.js 16 replaced `middleware.ts` with `proxy.ts` (Node.js runtime, always).
//
// Responsibilities:
//   1. Refresh the Supabase session cookies on every /admin request.
//   2. Reject anonymous requests to /admin (redirect) and /api/admin/** (401).
//
// This is the first gate only. The authoritative check — is this email an
// active row in public.admin_users? — runs server-side in every page/route
// through modules/admin/lib/auth.ts.

import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { resolvePublicSupabaseConfig } from '@/modules/admin/lib/publicEnv'

type PendingCookie = { name: string; value: string; options: CookieOptions }

const redirectToLogin = (request: NextRequest): NextResponse => {
  const loginUrl = new URL('/login', request.url)
  loginUrl.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search)
  return NextResponse.redirect(loginUrl)
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isAdminApi = pathname.startsWith('/api/admin/')

  const config = resolvePublicSupabaseConfig()
  if (!config) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: 'Supabase no está configurado en el servidor.' },
        { status: 503 }
      )
    }
    return redirectToLogin(request)
  }

  let pendingCookies: PendingCookie[] = []
  let pendingHeaders: Record<string, string> = {}

  const applySession = (target: NextResponse) => {
    pendingCookies.forEach(({ name, value, options }) =>
      target.cookies.set(name, value, options)
    )
    Object.entries(pendingHeaders).forEach(([key, value]) =>
      target.headers.set(key, value)
    )
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        pendingCookies = cookiesToSet
        pendingHeaders = { ...pendingHeaders, ...headers }
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        )
        response = NextResponse.next({ request })
        applySession(response)
      }
    }
  })

  const {
    data: { user }
  } = await supabase.auth.getUser()

  if (user) {
    applySession(response)
    return response
  }

  if (isAdminApi) {
    const unauthorized = NextResponse.json(
      { error: 'No autenticado.' },
      { status: 401 }
    )
    applySession(unauthorized)
    return unauthorized
  }

  const login = redirectToLogin(request)
  applySession(login)
  return login
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*']
}
