import { AdminPanel } from '@/modules/admin/components/AdminPanel'
import { requireAdminPage } from '@/modules/admin/lib/auth'
import type { FacultyOption } from '@/modules/admin/lib/ui'
import { getSupabaseAdmin } from '@/modules/report/lib/supabaseAdmin'

export const dynamic = 'force-dynamic'

export default async function AdminHomePage() {
  const admin = await requireAdminPage()

  let faculties: FacultyOption[] = []
  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { data, error } = await supabase
      .from('faculties')
      .select('code, name')
      .eq('is_active', true)
      .order('name')

    if (error) {
      console.error('[admin] faculties lookup failed:', error.message)
    } else {
      faculties = (data ?? []) as FacultyOption[]
    }
  }

  return <AdminPanel admin={admin} faculties={faculties} />
}
