import type { Metadata, Viewport } from 'next'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'
import '@fontsource/montserrat/800.css'
import '@fontsource/montserrat/900.css'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import './globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata: Metadata = {
  title: 'Campus Limpio UAGRM · Piloto FICCT',
  description:
    'Piloto FICCT y plataforma integral para toda la UAGRM. Reporta incidencias de limpieza e infraestructura con fotografía y geolocalización por módulo.',
  keywords: 'UAGRM, FICCT, Campus Limpio, Ciudad Universitaria, Santa Cruz, reportes',
  authors: [{ name: 'Universidad Autónoma Gabriel René Moreno · FICCT' }],
  robots: 'index, follow',
  openGraph: {
    title: 'Campus Limpio UAGRM · Piloto FICCT',
    description:
      'Plataforma integral de reporte y gestión operativa para la Ciudad Universitaria UAGRM.',
    type: 'website',
    locale: 'es_BO'
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1
}

export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" className="scroll-smooth">
      <body className="bg-surface text-on-surface antialiased selection:bg-primary selection:text-white">
        {children}
        <Toaster
          position="top-center"
          reverseOrder={false}
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: '14px',
              background: '#0f172a',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 600
            }
          }}
        />
      </body>
    </html>
  )
}
