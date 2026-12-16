import Link from 'next/link'
import { Building2, ShieldCheck } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white px-6 py-14">
      <div className="mx-auto max-w-[1280px]">
        <div className="grid gap-10 border-b border-slate-100 pb-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-lg font-black tracking-tight text-primary">
                  Campus Limpio UAGRM
                </p>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-secondary">
                  Piloto FICCT · Plataforma integral para toda la UAGRM
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              Iniciativa tecnológica orientada al cuidado ambiental, mantenimiento oportuno y trazabilidad operativa en la Ciudad Universitaria.
            </p>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h6 className="font-display text-xs font-extrabold uppercase tracking-widest text-primary">
              Navegación
            </h6>
            <nav className="flex flex-col gap-2.5 text-sm font-medium text-slate-600">
              <a href="#estado-piloto" className="transition-colors hover:text-primary">
                Estado del Piloto
              </a>
              <a href="#como-funciona" className="transition-colors hover:text-primary">
                Flujo de Atención
              </a>
              <a href="#report-form" className="transition-colors hover:text-primary">
                Reportar Incidente
              </a>
            </nav>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h6 className="font-display text-xs font-extrabold uppercase tracking-widest text-primary">
              Gestión Institucional
            </h6>
            <nav className="flex flex-col gap-2.5 text-sm font-medium text-slate-600">
              <Link href="/admin" className="transition-colors hover:text-primary">
                Panel Administrativo
              </Link>
              <Link href="/login" className="transition-colors hover:text-primary">
                Acceso Autoridades
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 text-xs font-semibold text-slate-500 sm:flex-row sm:items-center">
          <p>Universidad Autónoma Gabriel René Moreno · Piloto FICCT</p>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            Datos protegidos y evidencias privadas
          </span>
        </div>
      </div>
    </footer>
  )
}
