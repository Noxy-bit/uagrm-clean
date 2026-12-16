'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Building2, PlusCircle, Shield } from 'lucide-react'
import Button from '../ui/Button'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToForm = () => {
    document.getElementById('report-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header
      className={`fixed top-0 z-50 w-full px-3 transition-all duration-200 sm:px-6 ${
        scrolled ? 'pt-2.5' : 'pt-4'
      }`}
    >
      <nav
        aria-label="Navegación principal"
        className="glass mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 rounded-2xl px-4 shadow-[0_10px_30px_-14px_rgba(0,51,153,0.18)] sm:h-[72px] sm:px-6"
      >
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-black tracking-tight text-primary sm:text-lg">
              Campus Limpio UAGRM
            </p>
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-secondary">
              Piloto FICCT · Toda la UAGRM
            </p>
          </div>
        </Link>

        <div className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
          <a href="#estado-piloto" className="transition-colors hover:text-primary">
            Estado del piloto
          </a>
          <a href="#como-funciona" className="transition-colors hover:text-primary">
            Proceso
          </a>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          >
            <Shield className="h-4 w-4 text-primary/70" aria-hidden="true" />
            Panel
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary md:hidden"
          >
            Panel
          </Link>
          <Button
            variant="primary"
            size="sm"
            onClick={scrollToForm}
            icon={<PlusCircle className="h-4 w-4" aria-hidden="true" />}
          >
            <span className="hidden sm:inline">Reportar Incidente</span>
            <span className="sm:hidden">Reportar</span>
          </Button>
        </div>
      </nav>
    </header>
  )
}
