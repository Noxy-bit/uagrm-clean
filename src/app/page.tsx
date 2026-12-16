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
      <Navbar />
      <main className="relative overflow-x-clip">
        <Hero campusPhotoSrc={campusPhotoSrc} />
        <ReportForm />
        <CampusStatusSection stats={stats} />
      </main>
      <Footer />
    </div>
  )
}
