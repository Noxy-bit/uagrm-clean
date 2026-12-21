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
import Script from 'next/script'

export const metadata: Metadata = {
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'EcoUAGRM' },
  icons: { apple: '/pwa-any-192.png' },
  title: 'Campus Limpio UAGRM · Piloto FICCT',
  description:
    'Reporta en menos de un minuto problemas de limpieza, baños, iluminación o mobiliario en la Ciudad Universitaria de la UAGRM. Solo toma una foto.',
  keywords: 'UAGRM, FICCT, Campus Limpio, Ciudad Universitaria, Santa Cruz, reportes',
  authors: [{ name: 'Universidad Autónoma Gabriel René Moreno · FICCT' }],
  robots: 'index, follow',
  openGraph: {
    title: 'Campus Limpio UAGRM · Piloto FICCT',
    description:
      'Toma una foto y ayúdanos a cuidar la Ciudad Universitaria de la UAGRM.',
    type: 'website',
    locale: 'es_BO'
  }
}

export const viewport: Viewport = {
  themeColor: '#173e85',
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
        <Script src="/register-sw.js" strategy="afterInteractive" />
        <Toaster
          position="bottom-center"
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
