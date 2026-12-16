// app/api/stats/route.ts
// Public, non-PII aggregated telemetry for the landing page.

import { NextResponse } from 'next/server'
import { getPublicCampusStats } from '@/modules/report/lib/publicStats'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  const stats = await getPublicCampusStats()
  return NextResponse.json(stats, {
    status: 200,
    headers: { 'Cache-Control': 'no-store, max-age=0' }
  })
}
