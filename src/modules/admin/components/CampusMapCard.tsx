'use client'

import dynamic from 'next/dynamic'
import type { AdminReport } from '@/modules/admin/lib/reports'

interface CampusMapCardProps {
  reports: AdminReport[]
  onSelectReport?: (report: AdminReport) => void
  heightClassName?: string
}

const DynamicCampusMap = dynamic(
  () => import('./CampusMap').then((mod) => mod.CampusMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-500 xl:h-[430px]">
        Cargando mapa de Ciudad Universitaria…
      </div>
    )
  }
)

export function CampusMapCard(props: CampusMapCardProps) {
  return <DynamicCampusMap {...props} />
}
