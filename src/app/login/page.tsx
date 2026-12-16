import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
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

  // A session that is already authorized skips the login screen entirely.
  const session = await getAdminSession()
  if (session.ok) {
    redirect(safeNextPath(params.next))
  }

  const errorMessage = params.error
    ? (ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.default)
    : null

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface bg-mesh px-4 py-12">
      <div className="hero-blob" aria-hidden="true" />

      <section className="glass relative w-full max-w-md rounded-4xl border border-white/60 p-8 shadow-2xl sm:p-10">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-uagrm text-white shadow-lg">
            <span className="material-symbols-outlined text-3xl">school</span>
          </span>
          <p className="mb-1 font-display text-xs font-bold uppercase tracking-[0.3em] text-primary">
            Campus Limpio UAGRM
          </p>
          <h1 className="font-display text-2xl font-extrabold text-on-surface">
            Panel de Administración
          </h1>
          <p className="mt-2 text-sm text-on-surface-variant">
            Acceso exclusivo para personal autorizado. Inicia sesión con tu correo
            de Google o institucional.
          </p>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <LoginButton nextPath={safeNextPath(params.next)} />

        <p className="mt-6 text-center text-xs leading-relaxed text-on-surface-variant">
          El acceso lo decide la lista de administradores de la UAGRM: si tu correo
          no está registrado, el inicio de sesión se rechaza aunque tu cuenta de
          Google sea válida.
        </p>

        <div className="mt-8 border-t border-slate-200/70 pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary-dark"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Volver al portal ciudadano
          </Link>
        </div>
      </section>
    </main>
  )
}
