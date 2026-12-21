import { hasGlobalScope, type AdminScope } from './scope'

export const canManageRewards = (admin: AdminScope) =>
  admin.role === 'superadmin' && hasGlobalScope(admin)

export const rewardCategories = {
  ropa: 'Ropa', utiles: 'Útiles', calculadora: 'Calculadora', cuaderno: 'Cuaderno'
}

export interface RewardItem {
  id: string
  name: string
  photo_url: string | null
  category: keyof typeof rewardCategories
  points_cost: number
  stock: number
  active: boolean
}

export const rewardDecisions = (status: string) => {
  if (status === 'pending') return ['approved', 'rejected'] as const
  if (status === 'approved') return ['delivered', 'rejected'] as const
  return []
}

export function catalogPayload(form: FormData, item: RewardItem | null) {
  return {
    action: 'catalog',
    ...(item && { id: item.id, expectedStock: item.stock }),
    name: String(form.get('name')).trim(),
    photo_url: String(form.get('photo')).trim() || null,
    category: form.get('category'),
    points_cost: Number(form.get('cost')),
    stock: Number(form.get('stock')),
    active: form.has('active')
  }
}
