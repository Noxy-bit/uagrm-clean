import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Building2 } from 'lucide-react'
import { LoginButton } from '@/modules/admin/components/LoginButton'
import { getAdminSession } from '@/modules/admin/lib/auth'

export const metadata: Metadata = {
  title: 'Acceso administrativo | Campus Limpio UAGRM',
  description: 'Acceso restringido al panel de administración de Campus Limpio UAGRM.',
  robots: 'noindex, nofollow'
}

const ERROR_MESSAGES: Record<string, string> = {
  oauth:
    'El inicio de sesión con Google no se completó. Puedes intentarlo de nuevo cuando quieras.',
  callback:
    'El enlace de acceso expiró o no es válido. Inicia sesión de nuevo con Google.',
  unauthorized:
    'Ese correo no está autorizado para el panel. Solicita acceso a un superadministrador de la UAGRM.',
  inactive:
    'Tu acceso al panel está desactivado. Contacta a un superadministrador para reactivarlo.',
  config:
    'El panel todavía no está configurado: faltan las credenciales de Supabase en el servidor.',
  unavailable:
    'No pudimos validar tu acceso en este momento. Intenta de nuevo en unos minutos.',
  default: 'No se pudo completar el acceso. Intenta de nuevo.'
}

const safeNextPath = (value: string | undefined): string =>
  value && value.startsWith('/') && !value.startsWith('//') ? value : '/admin'

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const params = await searchParams

  const session = await getAdminSession()
  if (session.ok) {
    redirect(safeNextPath(params.next))
  }

  const errorMessage = params.error
    ? (ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.default)
    : null

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface bg-mesh px-4 py-12">
      <section className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_24px_60px_-24px_rgba(0,51,153,0.18)] sm:p-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-primary/20">
            <Building2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mb-1 font-display text-[11px] font-extrabold uppercase tracking-[0.22em] text-secondary">
            Piloto FICCT · Campus Limpio UAGRM
          </p>
          <h1 className="font-display text-2xl font-black text-on-surface">
            Panel de Administración
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
            Acceso exclusivo para autoridades y operadores autorizados. Inicia sesión con tu correo de Google o institucional.
          </p>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {errorMessage}
          </p>
        )}

        <LoginButton nextPath={safeNextPath(params.next)} />

        <p className="mt-6 text-center text-xs leading-relaxed text-on-surface-variant">
          El acceso lo decide la lista de administradores de la UAGRM: si tu correo no está registrado, el inicio de sesión se rechaza aunque tu cuenta de Google sea válida.
        </p>

        <div className="mt-8 border-t border-slate-200/70 pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary transition-colors hover:text-primary-dark"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al portal ciudadano
          </Link>
        </div>
      </section>
    </main>
  )
}
