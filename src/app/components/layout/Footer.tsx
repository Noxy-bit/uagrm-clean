import Image from 'next/image'
import Link from 'next/link'
import { Leaf } from 'lucide-react'

const PUBLIC_LINKS = [
  { href: '#report-form', label: 'Reportar un problema' },
  { href: '#estado-piloto', label: 'Avances' }
] as const

export default function Footer() {
  return (
    <footer className="bg-radar-bg px-6 pb-8 pt-12 text-slate-300">
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
              <Leaf className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
            <p className="font-display text-base font-black tracking-tight text-white">
              Campus Limpio UAGRM
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {PUBLIC_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hidden transition-colors hover:text-white sm:inline"
              >
                {link.label}
              </a>
            ))}
            <Link href="/login" className="font-semibold text-slate-200 transition-colors hover:text-white">
              Acceso autoridades
            </Link>
          </div>
        </div>

        <nav aria-label="Políticas" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/privacidad" className="underline hover:text-white">Privacidad</Link>
          <Link href="/eliminar-cuenta" className="underline hover:text-white">Eliminar cuenta o datos</Link>
          <Link href="/terminos" className="underline hover:text-white">Términos de uso</Link>
        </nav>

        <div className="mt-8 flex flex-col items-start gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
          <div className="shrink-0 rounded-2xl border border-white/15 bg-white/[0.06] p-2 ring-1 ring-white/10">
            <Image
              src="/images/brand/escudo-ficct.webp"
              alt="Escudo de la Facultad de Ingeniería en Ciencias de la Computación y Telecomunicaciones (FICCT)"
              width={308}
              height={400}
              className="h-14 w-auto sm:h-16"
            />
          </div>
          <div>
            <p className="font-display text-sm font-extrabold text-white">
              Desarrollado en el marco del piloto FICCT · UAGRM
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Facultad de Ingeniería en Ciencias de la Computación y Telecomunicaciones ·
              Universidad Autónoma Gabriel René Moreno · Santa Cruz de la Sierra, Bolivia
            </p>
          </div>
        </div>

        <p className="mt-6 text-[11px] leading-relaxed text-slate-400">
          Foto de portada:{' '}
          <a
            href="https://commons.wikimedia.org/wiki/File:UAGRM,_Bolivia.jpg"
            className="underline decoration-slate-500 underline-offset-2 hover:text-white"
            target="_blank"
            rel="noopener noreferrer"
          >
            Parallelepiped09
          </a>
          , CC BY-SA 4.0 · Escudo FICCT:{' '}
          <a
            href="https://commons.wikimedia.org/wiki/File:Escudo_FICCT.png"
            className="underline decoration-slate-500 underline-offset-2 hover:text-white"
            target="_blank"
            rel="noopener noreferrer"
          >
            Wikimedia Commons
          </a>
          , CC BY-SA 3.0
        </p>
      </div>
    </footer>
  )
}
