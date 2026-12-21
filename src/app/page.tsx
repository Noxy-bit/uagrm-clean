import Navbar from '@/app/components/layout/Navbar'
import Footer from '@/app/components/layout/Footer'
import Hero from '@/sections/Hero'
import CampusStatusSection from '@/sections/CampusStatusSection'
import ReportForm from '@/modules/report/components/ReportForm'
import { resolveHeroCampusImage } from '@/lib/campusImages'
import { getPublicCampusStats } from '@/modules/report/lib/publicStats'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const [campusPhotoSrc, stats] = await Promise.all([
    Promise.resolve(resolveHeroCampusImage()),
    getPublicCampusStats()
  ])

  return (
    <div className="min-h-screen bg-mesh">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:p-4 focus:font-bold focus:text-primary">
        Saltar al contenido
      </a>
      <Navbar />
      <main id="contenido" tabIndex={-1} className="relative overflow-x-clip">
        <Hero campusPhotoSrc={campusPhotoSrc} />
        <ReportForm />
        <CampusStatusSection stats={stats} />
      </main>
      <Footer />
    </div>
  )
}
