// app/api/health/route.ts
// Lightweight liveness probe.
//
// Purpose: Supabase pauses Free projects after 7 days without database
// activity. A scheduled GitHub Actions workflow hits this endpoint so the
// project stays awake at zero cost.
//
// The database check issues a real PostgREST query, not just a TCP handshake,
// because that is what generates the activity Supabase measures.

import { NextResponse } from 'next/server'

import { getSupabasePublicConfig } from '@/modules/report/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type DatabaseStatus = 'ok' | 'degraded' | 'not_configured' | 'unreachable'

interface HealthPayload {
  status: 'ok' | 'degraded'
  timestamp: string
  database: DatabaseStatus
  hint?: string
}

const checkDatabase = async (): Promise<{ status: DatabaseStatus; hint?: string }> => {
  const config = getSupabasePublicConfig()

  if (!config) {
    return {
      status: 'not_configured',
      hint: 'Set SUPABASE_URL and SUPABASE_ANON_KEY to enable the keep-alive check.'
    }
  }

  // Reaching PostgREST makes Postgres resolve the request, which counts as
  // activity. The table does not need to exist for the wake-up to work.
  const endpoint = `${config.url.replace(/\/$/, '')}/rest/v1/${process.env.SUPABASE_HEALTH_TABLE ?? 'reports'}?select=id&limit=1`

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000)
    })

    // Any HTTP response means the project answered. A missing table is still a
    // live project; that is reported as degraded rather than unreachable.
    return { status: response.ok ? 'ok' : 'degraded' }
  } catch {
    return { status: 'unreachable' }
  }
}

export async function GET() {
  const database = await checkDatabase()
  const isHealthy = database.status === 'ok'

  const payload: HealthPayload = {
    status: isHealthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    database: database.status,
    ...(database.hint ? { hint: database.hint } : {})
  }

  return NextResponse.json(payload, {
    status: isHealthy ? 200 : 503,
    headers: { 'Cache-Control': 'no-store, max-age=0' }
  })
}
