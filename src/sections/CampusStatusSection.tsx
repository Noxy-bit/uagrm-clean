import { Building2, CheckCircle2, Clock, Inbox, MapPin, Radio } from 'lucide-react'
import type { PublicCampusStats } from '@/modules/report/lib/publicStats'

interface CampusStatusSectionProps {
  stats: PublicCampusStats
}

const formatAvgHours = (hours: number | null): string => {
  if (hours === null) return 'Sin datos'
  if (hours < 0.1) return '< 1 h'
  if (hours < 24) return `${hours.toFixed(1)} h`
  return `${(hours / 24).toFixed(1)} d`
}

export default function CampusStatusSection({ stats }: CampusStatusSectionProps) {
  const maxZoneCount = stats.zoneBreakdown.reduce(
    (max, item) => Math.max(max, item.count),
    0
  )

  const statusPill = !stats.configured
    ? 'Piloto listo para iniciar'
    : stats.total > 0
      ? 'Actualizado en tiempo real'
      : 'Esperando los primeros reportes'

  return (
    <section
      id="estado-piloto"
      className="scroll-mt-24 border-t border-slate-200/70 bg-white px-4 py-12 sm:px-6 md:py-16"
    >
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-secondary">
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              Avances en el campus
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-black tracking-tight text-slate-950 sm:text-3xl md:text-4xl">
              Así va nuestro campus
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 md:text-base">
              Reportes reales recibidos en la Ciudad Universitaria.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start rounded-full border border-slate-200 bg-surface px-4 py-2 text-xs font-bold text-slate-700 md:self-auto">
            <span
              className={`h-2 w-2 rounded-full ${
                stats.configured && stats.total > 0 ? 'bg-emerald-500' : 'bg-primary'
              }`}
            />
            {statusPill}
          </div>
        </div>

        {stats.total === 0 ? (
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-surface p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="font-display text-base font-extrabold text-slate-950">
                Todavía no hay reportes registrados
              </p>
              <p className="text-sm text-slate-600">
                Cuando la comunidad envíe los primeros avisos, aquí verás los totales y el avance por zona de la Ciudad Universitaria.
              </p>
            </div>
            <a
              href="#report-form"
              className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-primary-dark"
            >
              Enviar el primer reporte
            </a>
          </div>
        ) : (
          <>
            {/* 4 Real KPI Cards */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-600">
                    Reportes recibidos
                  </span>
                  <Inbox className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-2xl font-black tabular-nums text-slate-950 sm:text-3xl">
                  {stats.total}
                </p>
                <p className="mt-1 text-xs text-slate-500">Enviados por la comunidad</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-600">
                    En camino
                  </span>
                  <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-2xl font-black tabular-nums text-slate-950 sm:text-3xl">
                  {stats.pending + stats.inReview}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.pending} pendientes · {stats.inReview} en revisión
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-600">
                    Resueltos
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-2xl font-black tabular-nums text-emerald-700 sm:text-3xl">
                  {stats.resolved}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {Math.round((stats.resolved / stats.total) * 100)}% de resolución
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-600">
                    Tiempo de respuesta
                  </span>
                  <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-2xl font-black tabular-nums text-primary sm:text-3xl">
                  {formatAvgHours(stats.avgResolutionHours)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Promedio hasta resolver un reporte
                </p>
              </div>
            </div>

            {/* Real Zone Breakdown */}
            <div className="mt-6 rounded-3xl border border-slate-200 bg-surface p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-slate-950">
                    Reportes por zona
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Cada reporte se asigna a la zona y facultad más cercanas.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                  <MapPin className="h-4 w-4 text-secondary" aria-hidden="true" />
                  Zonas principales del campus
                </span>
              </div>

              <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {stats.zoneBreakdown.map((zone) => {
                  const barPercent =
                    zone.count > 0 && maxZoneCount > 0
                      ? Math.max(8, (zone.count / maxZoneCount) * 100)
                      : 0
                  return (
                    <div
                      key={zone.id}
                      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-extrabold text-slate-900">
                            {zone.shortLabel}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-slate-500">
                            {zone.facultyCode ? zone.facultyCode : 'Área común'}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-primary">
                          {zone.count}
                        </span>
                      </div>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        {barPercent > 0 && (
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${barPercent}%` }}
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
