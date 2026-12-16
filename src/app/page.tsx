import Navbar from '@/app/components/layout/Navbar'
import Footer from '@/app/components/layout/Footer'
import Hero from '@/sections/Hero'
import CampusStatusSection from '@/sections/CampusStatusSection'
import ProblemSection from '@/sections/ProblemSection'
import HowItWorks from '@/sections/HowItWorks'
import FinalCTA from '@/sections/FinalCTA'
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
    <main className="relative overflow-x-clip bg-mesh pt-24">
      <Navbar />
      <Hero campusPhotoSrc={campusPhotoSrc} />
      <HowItWorks />
      <ProblemSection />
      <ReportForm />
      <CampusStatusSection stats={stats} />
      <FinalCTA />
      <Footer />
    </main>
  )
}
