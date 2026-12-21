import Link from 'next/link'
import { redirect } from 'next/navigation'
import { RewardsAdmin } from '@/modules/admin/components/RewardsAdmin'
import { requireAdminPage } from '@/modules/admin/lib/auth'
import { canManageRewards } from '@/modules/admin/lib/rewards'

export default async function RewardsPage() {
  if (!canManageRewards(await requireAdminPage())) redirect('/admin')

  return (
    <>
      <Link href="/admin" className="inline-block py-2 font-bold text-primary underline">Volver al panel</Link>
      <RewardsAdmin />
    </>
  )
}
