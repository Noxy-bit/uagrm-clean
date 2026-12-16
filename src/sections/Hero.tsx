'use client'

import Image from 'next/image'
import { ArrowDown, Camera, Clock3, MapPin, PlusCircle, UserRound } from 'lucide-react'
import Button from '@/app/components/ui/Button'

interface HeroProps {
  campusPhotoSrc: string | null
}

const HIGHLIGHTS = [
  { icon: Clock3, label: 'Menos de 1 minuto' },
  { icon: UserRound, label: 'Sin crear cuenta' },
  { icon: MapPin, label: 'Llega a quien lo resuelve' }
] as const

export default function Hero({ campusPhotoSrc }: HeroProps) {
  const scrollToForm = () => {
    document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative mx-auto max-w-[1180px] px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-14">
      <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="space-y-7 lg:col-span-6">
          <p className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-primary/[0.07] px-3.5 py-1.5 text-xs font-bold text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" aria-hidden="true" />
            Ciudad Universitaria · Santa Cruz
          </p>

          <h1 className="animate-fade-up delay-1 font-display text-4xl font-black leading-[1.05] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.6rem]">
            Cuidemos juntos nuestra{' '}
            <span className="text-primary">Ciudad Universitaria</span>
          </h1>

          <p className="animate-fade-up delay-2 max-w-lg text-lg leading-relaxed text-slate-600">
            ¿Un basurero lleno, un baño sin agua o una luz apagada? Toma una foto y
            avísanos. Nosotros ubicamos el lugar y se lo hacemos llegar al equipo que
            puede resolverlo.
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
            <a
              href="#como-funciona"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-white hover:text-primary"
            >
              ¿Cómo funciona?
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <ul className="animate-fade-up delay-3 flex flex-wrap gap-x-6 gap-y-3 pt-1 text-sm font-semibold text-slate-600">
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
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0a1d4d] to-primary shadow-[0_30px_70px_-30px_rgba(0,51,153,0.45)]">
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
              <figcaption className="absolute left-4 top-4 rounded-full bg-slate-950/35 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm sm:left-5 sm:top-5">
                Ciudad Universitaria · UAGRM
              </figcaption>
            </div>

            <div className="absolute -bottom-6 right-4 hidden items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)] sm:flex lg:-left-8 lg:right-auto">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                <Camera className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">Foto + ubicación</p>
                <p className="text-xs text-slate-500">y tu reporte queda enviado</p>
              </div>
            </div>
          </figure>
        </div>
      </div>
    </section>
  )
}
