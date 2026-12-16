'use client'

import Image from 'next/image'
import { ArrowDown, Building2, Camera, MapPin, PlusCircle, ShieldCheck } from 'lucide-react'
import Button from '@/app/components/ui/Button'

interface HeroProps {
  campusPhotoSrc: string | null
}

export default function Hero({ campusPhotoSrc }: HeroProps) {
  const scrollToForm = () => {
    document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative mx-auto max-w-[1280px] px-4 pb-16 pt-6 sm:px-6 md:pb-24 md:pt-10">
      <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Editorial Left Column */}
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white px-4 py-1.5 text-xs font-bold tracking-wide text-primary shadow-xs">
            <span className="h-2 w-2 rounded-full bg-secondary" />
            <span>Piloto FICCT · Plataforma integral para toda la UAGRM</span>
          </div>

          <h1 className="font-display text-4xl font-black leading-[1.06] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
            Cuidamos juntos nuestra{' '}
            <span className="text-primary">Ciudad Universitaria</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Reporta incidencias de limpieza, sanitarios, iluminación o mobiliario en la
            Universidad Autónoma Gabriel René Moreno con fotografía, ubicación GPS y
            detección automática del módulo más cercano.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <Button
              variant="primary"
              size="lg"
              onClick={scrollToForm}
              icon={<PlusCircle className="h-5 w-5" aria-hidden="true" />}
            >
              Realizar Reporte
            </Button>
            <a
              href="#estado-piloto"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary"
            >
              Ver estado del piloto
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6">
            <div>
              <p className="font-display text-sm font-extrabold text-primary">Sin registro previo</p>
              <p className="mt-0.5 text-xs text-slate-500">Acceso directo con tu Nro. UAGRM</p>
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-primary">Foto + GPS real</p>
              <p className="mt-0.5 text-xs text-slate-500">Sugiere módulo más cercano</p>
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-primary">Trazabilidad</p>
              <p className="mt-0.5 text-xs text-slate-500">Ticket único por facultad</p>
            </div>
          </div>
        </div>

        {/* Campus Visual Right Column */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-[0_24px_60px_-24px_rgba(0,51,153,0.22)]">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-900">
              {campusPhotoSrc ? (
                <>
                  <Image
                    src={campusPhotoSrc}
                    alt="Ciudad Universitaria UAGRM — Módulo 236 FICCT"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                </>
              ) : (
                <div className="institutional-grid relative flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#07163b] via-[#00287a] to-[#003399] p-6 text-white sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/90 backdrop-blur-xs">
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Ciudad Universitaria · Santa Cruz
                    </div>
                    <span className="rounded-lg bg-secondary px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-white">
                      FICCT
                    </span>
                  </div>

                  {/* Clean institutional architectural schematic */}
                  <div className="my-auto space-y-3 py-4">
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { code: 'Módulo 236', tag: 'FICCT · Piloto', active: true },
                        { code: 'Módulo 224', tag: 'Tecnología', active: false },
                        { code: 'Módulo 212', tag: 'Politécnica', active: false }
                      ].map((mod) => (
                        <div
                          key={mod.code}
                          className={`rounded-xl border p-3 backdrop-blur-xs ${
                            mod.active
                              ? 'border-white/40 bg-white/15'
                              : 'border-white/15 bg-white/5'
                          }`}
                        >
                          <p className="font-display text-xs font-extrabold text-white">
                            {mod.code}
                          </p>
                          <p className="mt-0.5 text-[10px] font-medium text-white/75">
                            {mod.tag}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {['Biblioteca', 'Comedor', 'Campus Central'].map((area) => (
                        <div
                          key={area}
                          className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-semibold text-white/85"
                        >
                          {area}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-white/80">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                      <MapPin className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                      -17.7763, -63.1951
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Camera className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                      Evidencia georreferenciada
                    </span>
                  </div>
                </div>
              )}

              {campusPhotoSrc && (
                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/80">
                    Ciudad Universitaria · UAGRM
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold leading-snug">
                    Módulo 236 FICCT y campus central
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 pb-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                <ShieldCheck className="h-4 w-4 text-secondary" aria-hidden="true" />
                Gestión por facultad y zona
              </span>
              <span className="font-medium text-slate-500">
                Santa Cruz de la Sierra, Bolivia
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
