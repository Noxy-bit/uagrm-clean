import { adminError, adminJson, guardAdminApi } from '@/modules/admin/lib/api'
import { hasGlobalScope } from '@/modules/admin/lib/scope'
import { isValidUuid } from '@/modules/admin/lib/validation'
import { getSupabaseAdmin } from '@/modules/report/lib/supabaseAdmin'

async function authorize() {
  const guard = await guardAdminApi()
  if (!guard.ok) return { error: guard.response }
  if (guard.admin.role !== 'superadmin' || !hasGlobalScope(guard.admin)) {
    return { error: adminError(403, 'FORBIDDEN', 'Solo la dirección general administra los premios.') }
  }
  const db = getSupabaseAdmin()
  return db ? { db } : { error: adminError(503, 'NOT_CONFIGURED', 'Recompensas no disponibles.') }
}

export async function GET() {
  const auth = await authorize()
  if (!auth.db) return auth.error
  const [catalog, queue] = await Promise.all([
    auth.db.from('reward_catalog').select('*').order('name').limit(100),
    auth.db.from('reward_redemptions').select('*').in('status', ['pending', 'approved']).order('created_at').limit(100),
  ])
  if (catalog.error || queue.error) return adminError(503, 'DATABASE_FAILED', 'Recompensas no disponibles.')
  return adminJson({ catalog: catalog.data, queue: queue.data })
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return adminError(403, 'FORBIDDEN', 'Origen no permitido.')
  const auth = await authorize()
  if (!auth.db) return auth.error
  const input = await request.json().catch(() => null)
  if (input?.action === 'decide' && typeof input.id === 'string' && isValidUuid(input.id) && ['approved', 'rejected', 'delivered'].includes(input.status)) {
    const { error } = await auth.db.rpc('reward_decide', { p_id: input.id, p_status: input.status })
    return error ? adminError(409, 'REDEMPTION_FAILED', 'No se pudo cambiar el estado del canje.') : adminJson({ ok: true })
  }
  if (input?.action === 'catalog' && typeof input.name === 'string' && input.name.trim().length > 0 &&
      input.name.trim().length <= 100 && ['ropa', 'utiles', 'calculadora', 'cuaderno'].includes(input.category) &&
      Number.isInteger(input.points_cost) && input.points_cost >= 1 && input.points_cost <= 1000000 &&
      Number.isInteger(input.stock) && input.stock >= 0 && input.stock <= 1000000 && typeof input.active === 'boolean' &&
      (input.id == null || (typeof input.id === 'string' && isValidUuid(input.id))) &&
      (input.id == null || (Number.isInteger(input.expectedStock) && input.expectedStock >= 0 && input.expectedStock <= 2147483647)) &&
      (input.photo_url == null || (typeof input.photo_url === 'string' && input.photo_url.length <= 500 && /^https:\/\//.test(input.photo_url)))) {
    const fields = {
      name: input.name.trim(), category: input.category, points_cost: input.points_cost,
      stock: input.stock, active: input.active, photo_url: input.photo_url ?? null
    }
    const result = input.id
      ? await auth.db.from('reward_catalog').update(fields).eq('id', input.id).eq('stock', input.expectedStock).select('id').maybeSingle()
      : await auth.db.from('reward_catalog').insert(fields)
    if (input.id && !result.error && !result.data) {
      return adminError(409, 'CATALOG_STOCK_CHANGED', 'El stock cambió o el premio ya no existe. Recarga el catálogo antes de editar.')
    }
    return result.error ? adminError(409, 'CATALOG_FAILED', 'No se pudo guardar el premio.') : adminJson({ ok: true })
  }
  return adminError(400, 'INVALID_BODY', 'Solicitud inválida.')
}
