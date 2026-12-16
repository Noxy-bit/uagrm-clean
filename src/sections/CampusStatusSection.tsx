import { Building2, CheckCircle2, Clock, Inbox, MapPin, Radio } from 'lucide-react'
import type { PublicCampusStats } from '@/modules/report/lib/publicStats'

interface CampusStatusSectionProps {
  stats: PublicCampusStats
}

const formatAvgHours = (hours: number | null): string => {
  if (hours === null) return 'En medición'
  if (hours < 24) return `${hours.toFixed(1)} h`
  return `${(hours / 24).toFixed(1)} d`
}

export default function CampusStatusSection({ stats }: CampusStatusSectionProps) {
  const maxZoneCount = stats.zoneBreakdown.reduce(
    (max, item) => Math.max(max, item.count),
    0
  )

  const statusPill = !stats.configured
    ? 'Piloto listo · Base de datos pendiente de credenciales'
    : stats.total > 0
      ? 'Datos reales en vivo desde Supabase'
      : 'Piloto activo · Esperando los primeros reportes'

  return (
    <section
      id="estado-piloto"
      className="border-y border-slate-200/80 bg-white px-4 py-16 sm:px-6 md:py-24"
    >
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em] text-secondary">
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              Transparencia Operativa
            </span>
            <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
              Estado del Piloto en Ciudad Universitaria
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 md:text-base">
              Indicadores agregados directamente desde los reportes registrados. Sin métricas simuladas ni datos ficticios.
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

        {/* 4 Real KPI Cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Reportes registrados
              </span>
              <Inbox className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-3xl font-black tabular-nums text-slate-950">
              {stats.total}
            </p>
            <p className="mt-1 text-xs text-slate-500">Total acumulado en el campus</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                En atención / pendientes
              </span>
              <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-3xl font-black tabular-nums text-slate-950">
              {stats.pending + stats.inReview}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.pending} pendientes · {stats.inReview} en revisión
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Resueltos
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-3xl font-black tabular-nums text-emerald-700">
              {stats.resolved}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.total > 0
                ? `${Math.round((stats.resolved / stats.total) * 100)}% de resolución`
                : 'Se actualizará con los primeros cierres'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tiempo promedio
              </span>
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-3xl font-black tabular-nums text-primary">
              {formatAvgHours(stats.avgResolutionHours)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.zonesCovered} zonas base monitoreadas
            </p>
          </div>
        </div>

        {/* Real Zone Breakdown */}
        <div className="mt-8 rounded-3xl border border-slate-200 bg-surface p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-950">
                Cobertura por Zonas Priorizadas de Ciudad Universitaria
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Al capturar GPS, el formulario sugiere el módulo más cercano y lo vincula a su facultad.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              <MapPin className="h-4 w-4 text-secondary" aria-hidden="true" />
              6 zonas piloto + campus completo
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.zoneBreakdown.map((zone) => {
              const barPercent =
                maxZoneCount > 0 ? Math.max(8, (zone.count / maxZoneCount) * 100) : 0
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
                        {zone.facultyCode ? `Alcance ${zone.facultyCode}` : 'Área común UAGRM'}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-primary">
                      {zone.count}
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {stats.total === 0 && (
            <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-primary/25 bg-white px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-slate-700">
                Aún no hay reportes registrados en el entorno actual. Envía el primer reporte para verlo reflejado en estas estadísticas y en el mapa administrativo.
              </p>
              <a
                href="#report-form"
                className="shrink-0 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-dark"
              >
                Crear primer reporte
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
