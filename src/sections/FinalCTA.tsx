'use client'

import Link from 'next/link'
import { ArrowUpRight, PlusCircle } from 'lucide-react'
import Button from '@/app/components/ui/Button'

export default function FinalCTA() {
  const scrollToForm = () => {
    document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-4xl rounded-3xl border border-primary/15 bg-white p-8 text-center shadow-[0_20px_50px_-28px_rgba(0,51,153,0.2)] sm:p-12">
        <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-secondary">
          Compromiso Institucional
        </span>
        <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
          Piloto FICCT · Listo para escalar a toda la UAGRM
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
          La infraestructura de reportes, zonificación y administración por facultad ya está preparada para operar desde el Módulo 236 hacia todas las facultades del campus.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            variant="primary"
            size="lg"
            onClick={scrollToForm}
            icon={<PlusCircle className="h-5 w-5" aria-hidden="true" />}
          >
            Enviar Reporte Ahora
          </Button>
          <Link
            href="/admin"
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-surface px-6 py-3 text-sm font-bold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary"
          >
            Ir al Panel Administrativo
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
