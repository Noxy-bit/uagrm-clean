import Image from 'next/image'
import Link from 'next/link'
import { Leaf } from 'lucide-react'

const PUBLIC_LINKS = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#que-reportar', label: 'Qué reportar' },
  { href: '#report-form', label: 'Reportar un problema' },
  { href: '#estado-piloto', label: 'Avances' }
] as const

export default function Footer() {
  return (
    <footer className="bg-radar-bg px-6 pb-8 pt-14 text-slate-300">
      <div className="mx-auto max-w-[1180px]">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
                <Leaf className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <p className="font-display text-base font-black tracking-tight text-white">
                Campus Limpio UAGRM
              </p>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Una forma simple de cuidar entre todos la Ciudad Universitaria.
            </p>
          </div>

          <div className="flex gap-16">
            <nav aria-label="Secciones" className="flex flex-col gap-2.5 text-sm">
              {PUBLIC_LINKS.map((link) => (
                <a key={link.href} href={link.href} className="transition-colors hover:text-white">
                  {link.label}
                </a>
              ))}
            </nav>
            <nav aria-label="Acceso institucional" className="flex flex-col gap-2.5 text-sm">
              <Link href="/login" className="transition-colors hover:text-white">
                Acceso autoridades
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start gap-5 border-t border-white/10 pt-8 sm:flex-row sm:items-center">
          <Image
            src="/images/brand/escudo-ficct.webp"
            alt="Escudo de la Facultad de Ingeniería en Ciencias de la Computación y Telecomunicaciones (FICCT)"
            width={308}
            height={400}
            className="h-16 w-auto shrink-0"
          />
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

        <p className="mt-8 text-[11px] leading-relaxed text-slate-500">
          Foto de portada:{' '}
          <a
            href="https://commons.wikimedia.org/wiki/File:UAGRM,_Bolivia.jpg"
            className="underline decoration-slate-600 underline-offset-2 hover:text-slate-300"
            target="_blank"
            rel="noopener noreferrer"
          >
            Parallelepiped09
          </a>
          , CC BY-SA 4.0 · Escudo FICCT:{' '}
          <a
            href="https://commons.wikimedia.org/wiki/File:Escudo_FICCT.png"
            className="underline decoration-slate-600 underline-offset-2 hover:text-slate-300"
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
