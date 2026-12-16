// components/report/LocationBadge.tsx
import { MapPin, Building2, Navigation } from 'lucide-react'
import { findNearestCampusZone } from '../lib/campusZones'
import { hasValidCoordinates } from '../lib/validators'

interface LocationBadgeProps {
  lat: number | null
  lon: number | null
  selectedZone?: string
}

export const LocationBadge = ({ lat, lon, selectedZone }: LocationBadgeProps) => {
  if (!hasValidCoordinates({ lat, lon })) return null

  const latitude = lat as number
  const longitude = lon as number
  const nearest = findNearestCampusZone(latitude, longitude)

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-emerald-950">
      <div className="flex items-start gap-2.5">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-bold text-emerald-800">
            Ubicación GPS capturada
          </p>
          <p className="font-mono text-[11px] text-emerald-700">
            {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2 border-t border-emerald-200/80 pt-2.5 text-xs">
        {nearest.isWithinCampus ? (
          <>
            <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-slate-700">
              <span className="font-bold text-primary">
                {selectedZone || nearest.zone.label}
              </span>{' '}
              <span className="text-slate-500">
                (módulo cercano a ~{nearest.distanceMeters} m)
              </span>
            </p>
          </>
        ) : (
          <>
            <Navigation className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <p className="text-slate-600">
              Coordenadas fuera de Ciudad Universitaria · Puedes elegir un módulo abajo.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
