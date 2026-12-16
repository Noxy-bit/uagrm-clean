'use client'

import Image from 'next/image'
import { Clock3, PlusCircle, UserRound } from 'lucide-react'
import Button from '@/app/components/ui/Button'

interface HeroProps {
  campusPhotoSrc: string | null
}

const HIGHLIGHTS = [
  { icon: Clock3, label: 'Menos de 1 minuto' },
  { icon: UserRound, label: 'Sin crear cuenta' }
] as const

export default function Hero({ campusPhotoSrc }: HeroProps) {
  const scrollToForm = () => {
    document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative mx-auto max-w-[1180px] px-4 pb-8 pt-5 sm:px-6 md:pb-14 md:pt-10">
      <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-5 lg:col-span-6">
          <p className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-primary/[0.07] px-3.5 py-1.5 text-xs font-bold text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" aria-hidden="true" />
            Ciudad Universitaria · Santa Cruz
          </p>

          <h1 className="animate-fade-up delay-1 font-display text-3xl font-black leading-[1.06] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.4rem]">
            Cuidemos juntos nuestra{' '}
            <span className="text-primary">Ciudad Universitaria</span>
          </h1>

          <p className="animate-fade-up delay-2 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg">
            ¿Basura acumulada, baño sin agua o foco quemado? Sácale foto en segundos y avisa directo al encargado de tu módulo.
          </p>

          <div className="animate-fade-up delay-3 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              variant="primary"
              size="lg"
              onClick={scrollToForm}
              icon={<PlusCircle className="h-5 w-5" aria-hidden="true" />}
              className="hover:-translate-y-0.5"
            >
              Reportar un problema
            </Button>
          </div>

          <ul className="animate-fade-up delay-3 flex flex-wrap gap-x-6 gap-y-2 pt-0.5 text-sm font-semibold text-slate-600">
            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-2">
                <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-fade-up delay-2 lg:col-span-6">
          <figure className="relative">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a1d4d] to-primary shadow-[0_24px_60px_-28px_rgba(0,51,153,0.4)] sm:aspect-[4/3] sm:rounded-[2rem]">
              {campusPhotoSrc ? (
                <Image
                  src={campusPhotoSrc}
                  alt="Facultad de Humanidades de la UAGRM reflejada en la laguna de la Ciudad Universitaria"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
              ) : (
                <div className="institutional-grid absolute inset-0" aria-hidden="true" />
              )}
              <figcaption className="absolute left-4 top-4 rounded-full bg-slate-950/40 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm sm:left-5 sm:top-5">
                Ciudad Universitaria · UAGRM
              </figcaption>
            </div>
          </figure>
        </div>
      </div>
    </section>
  )
}
