import Link from 'next/link'
import type { ReactNode } from 'react'

export default function PolicyPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12">
      <Link href="/" className="font-semibold underline">Volver a Campus Limpio UAGRM</Link>
      <h1 className="text-3xl font-bold">{title}</h1>
      <div className="space-y-5 leading-relaxed">{children}</div>
      <nav aria-label="Políticas" className="flex flex-wrap gap-4 border-t pt-5 underline">
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/eliminar-cuenta">Eliminar cuenta o datos</Link>
        <Link href="/terminos">Términos de uso</Link>
      </nav>
    </main>
  )
}
