'use client'

import Link from 'next/link'
import { Leaf, PlusCircle } from 'lucide-react'
import Button from '../ui/Button'

export default function Navbar() {
  const scrollToForm = () => {
    document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header className="sticky top-0 z-50 w-full rounded-none border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <nav
        aria-label="Navegación principal"
        className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6"
      >
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
            <Leaf className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <p className="truncate font-display text-sm font-black tracking-tight text-slate-950 sm:text-base">
            Campus Limpio <span className="text-primary">UAGRM</span>
          </p>
        </Link>

        <div className="flex items-center gap-4 sm:gap-6">
          <div className="hidden items-center gap-6 text-sm font-semibold text-slate-600 sm:flex">
            <a href="#report-form" className="transition-colors hover:text-primary">
              Reportar
            </a>
            <a href="#estado-piloto" className="transition-colors hover:text-primary">
              Avances
            </a>
          </div>

          <a
            href="#estado-piloto"
            className="text-xs font-bold text-slate-600 transition-colors hover:text-primary sm:hidden"
          >
            Avances
          </a>

          <Button
            variant="primary"
            size="sm"
            onClick={scrollToForm}
            icon={<PlusCircle className="hidden h-4 w-4 sm:block" aria-hidden="true" />}
          >
            Reportar
          </Button>
        </div>
      </nav>
    </header>
  )
}
