'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Leaf, PlusCircle } from 'lucide-react'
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
        className={`glass mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 rounded-2xl px-4 transition-shadow duration-200 sm:px-5 ${
          scrolled ? 'shadow-[0_10px_30px_-14px_rgba(0,51,153,0.22)]' : 'shadow-none'
        }`}
      >
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
            <Leaf className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <p className="truncate font-display text-sm font-black sm:text-base tracking-tight text-slate-950">
            Campus Limpio <span className="text-primary">UAGRM</span>
          </p>
        </Link>

        <div className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
          <a href="#como-funciona" className="transition-colors hover:text-primary">
            Cómo funciona
          </a>
          <a href="#que-reportar" className="transition-colors hover:text-primary">
            Qué reportar
          </a>
          <a href="#estado-piloto" className="transition-colors hover:text-primary">
            Avances
          </a>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={scrollToForm}
          icon={<PlusCircle className="hidden h-4 w-4 sm:block" aria-hidden="true" />}
        >
          Reportar
        </Button>
      </nav>
    </header>
  )
}
