'use client'

import { PlusCircle } from 'lucide-react'
import Button from '@/app/components/ui/Button'

export default function FinalCTA() {
  const scrollToForm = () => {
    document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="px-4 py-16 sm:px-6 md:py-24">
      <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[2rem] bg-gradient-uagrm px-6 py-14 text-center text-white sm:px-12">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/[0.06]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-secondary/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-black tracking-tight md:text-4xl">
            Un campus limpio empieza con un reporte
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/80">
            Cada foto ayuda a que aulas, baños y áreas verdes estén mejor para todos.
          </p>
          <Button
            variant="glass"
            size="lg"
            onClick={scrollToForm}
            icon={<PlusCircle className="h-5 w-5" aria-hidden="true" />}
            className="mt-8 hover:-translate-y-0.5"
          >
            Reportar un problema
          </Button>
        </div>
      </div>
    </section>
  )
}
