// modules/report/lib/publicStats.ts
// Server-only aggregate telemetry for the public landing page and /api/stats.
// Exposes ONLY non-PII counts and zone totals; never individual reports,
// student register numbers, descriptions, or photo paths.

import { getSupabaseAdmin } from './supabaseAdmin'
import { UAGRM_CAMPUS_ZONES } from './campusZones'

export interface PublicZoneStat {
  id: string
  label: string
  shortLabel: string
  facultyCode: string | null
  count: number
}

export interface PublicCampusStats {
  configured: boolean
  total: number
  pending: number
  inReview: number
  resolved: number
  avgResolutionHours: number | null
  zonesCovered: number
  zoneBreakdown: PublicZoneStat[]
}

const PILOT_ZONES = UAGRM_CAMPUS_ZONES.filter((zone) => zone.isPilotFocus)

const emptyZoneBreakdown = (): PublicZoneStat[] =>
  PILOT_ZONES.map((zone) => ({
    id: zone.id,
    label: zone.label,
    shortLabel: zone.shortLabel,
    facultyCode: zone.facultyCode,
    count: 0
  }))

export const EMPTY_PUBLIC_STATS: PublicCampusStats = {
  configured: false,
  total: 0,
  pending: 0,
  inReview: 0,
  resolved: 0,
  avgResolutionHours: null,
  zonesCovered: PILOT_ZONES.length,
  zoneBreakdown: emptyZoneBreakdown()
}

interface RpcStatsPayload {
  total?: number
  byStatus?: Record<string, number>
  byZone?: { campusZone?: string | null; count?: number }[]
  avgResolutionHours?: number | null
}

export async function getPublicCampusStats(): Promise<PublicCampusStats> {
  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return EMPTY_PUBLIC_STATS
  }

  try {
    const { data, error } = await supabase.rpc('admin_report_stats', {
      p_faculty: 'ALL'
    })

    if (error || !data) {
      return { ...EMPTY_PUBLIC_STATS, configured: true }
    }

    const raw = data as RpcStatsPayload
    const byStatus = raw.byStatus ?? {}
    const zoneCounts = new Map<string, number>()

    for (const item of raw.byZone ?? []) {
      if (item.campusZone && typeof item.count === 'number') {
        zoneCounts.set(item.campusZone, item.count)
      }
    }

    const zoneBreakdown: PublicZoneStat[] = PILOT_ZONES.map((zone) => ({
      id: zone.id,
      label: zone.label,
      shortLabel: zone.shortLabel,
      facultyCode: zone.facultyCode,
      count:
        zoneCounts.get(zone.label) ??
        zoneCounts.get(zone.shortLabel) ??
        0
    }))

    return {
      configured: true,
      total: typeof raw.total === 'number' ? raw.total : 0,
      pending: byStatus.pending ?? 0,
      inReview: (byStatus.in_review ?? 0) + (byStatus.needs_triage ?? 0),
      resolved: byStatus.resolved ?? 0,
      avgResolutionHours:
        typeof raw.avgResolutionHours === 'number' ? raw.avgResolutionHours : null,
      zonesCovered: PILOT_ZONES.length,
      zoneBreakdown
    }
  } catch {
    return { ...EMPTY_PUBLIC_STATS, configured: true }
  }
}
