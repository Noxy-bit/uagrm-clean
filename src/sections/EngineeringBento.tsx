import { Camera, FileCheck2, MapPinned, ShieldCheck } from 'lucide-react'

export default function EngineeringBento() {
  return (
    <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 md:py-24">
      <div className="mb-12 max-w-2xl">
        <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-secondary">
          Arquitectura del Piloto
        </span>
        <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
          Diseñado para el campus real de la UAGRM
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Cada componente responde a restricciones concretas de red móvil, privacidad institucional y operación diaria.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="flex min-h-[260px] flex-col justify-between rounded-3xl bg-primary p-8 text-white shadow-lg shadow-primary/15 md:col-span-7">
          <div className="flex items-center justify-between">
            <span className="rounded-xl border border-white/25 bg-white/10 px-3 py-1 font-display text-xs font-black tracking-wider">
              01 · EVIDENCIA OPTIMIZADA
            </span>
            <Camera className="h-7 w-7 text-white/75" aria-hidden="true" />
          </div>
          <div className="mt-8">
            <h3 className="font-display text-2xl font-extrabold">
              Compresión automática en el dispositivo
            </h3>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/80">
              Las fotos tomadas desde el celular se optimizan automáticamente antes de enviarse, consumiendo menos datos móviles y manteniendo nitidez para el equipo de mantenimiento.
            </p>
          </div>
        </div>

        <div className="flex min-h-[260px] flex-col justify-between rounded-3xl bg-gradient-premium p-8 text-white shadow-lg shadow-primary/15 md:col-span-5">
          <div className="flex items-center justify-between">
            <span className="rounded-xl border border-white/25 bg-white/10 px-3 py-1 font-display text-xs font-black tracking-wider">
              02 · ZONIFICACIÓN
            </span>
            <MapPinned className="h-7 w-7 text-white/80" aria-hidden="true" />
          </div>
          <div className="mt-8">
            <h3 className="font-display text-2xl font-extrabold">
              Detección de módulo cercano
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/85">
              Con las coordenadas GPS, la plataforma sugiere automáticamente el módulo o sector de Ciudad Universitaria (236 FICCT, 224, 212, Biblioteca, Comedor, Campus Central).
            </p>
          </div>
        </div>

        <div className="premium-engineering-card flex min-h-[240px] flex-col justify-between rounded-3xl p-8 md:col-span-5">
          <div className="flex items-center justify-between">
            <span className="rounded-xl bg-primary/10 px-3 py-1 font-display text-xs font-black tracking-wider text-primary">
              03 · TRAZABILIDAD
            </span>
            <FileCheck2 className="h-7 w-7 text-primary" aria-hidden="true" />
          </div>
          <div className="mt-8">
            <h3 className="font-display text-xl font-extrabold text-slate-950">
              Tickets únicos UAGRM-XXXX
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Cada incidencia recibe un código legible y recorre estados claros: Pendiente, En revisión, Triage o Resuelto con nota de cierre y marca temporal.
            </p>
          </div>
        </div>

        <div className="premium-engineering-card flex min-h-[240px] flex-col justify-between rounded-3xl p-8 md:col-span-7">
          <div className="flex items-center justify-between">
            <span className="rounded-xl bg-secondary/10 px-3 py-1 font-display text-xs font-black tracking-wider text-secondary">
              04 · SEGURIDAD Y ROLES
            </span>
            <ShieldCheck className="h-7 w-7 text-secondary" aria-hidden="true" />
          </div>
          <div className="mt-8">
            <h3 className="font-display text-xl font-extrabold text-slate-950">
              Panel administrativo por facultad con acceso controlado
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
              Las autoridades y operadores ingresan con Google OAuth validado contra lista blanca. Las evidencias permanecen privadas mediante enlaces firmados de 60 segundos y exportación CSV oficial.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
