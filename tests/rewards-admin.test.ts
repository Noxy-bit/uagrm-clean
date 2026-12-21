import assert from 'node:assert/strict'
import test from 'node:test'
import { canManageRewards, catalogPayload, rewardDecisions, type RewardItem } from '../src/modules/admin/lib/rewards'

test('only superadmins may administer rewards, including those with an assigned faculty', () => {
  assert.equal(canManageRewards({ role: 'superadmin', faculty_scope: 'ALL' }), true)
  assert.equal(canManageRewards({ role: 'superadmin', faculty_scope: 'FICCT' }), true)
  assert.equal(canManageRewards({ role: 'autoridad', faculty_scope: 'ALL' }), false)
})

test('catalog edit sends the stock from the editor snapshot and supports retirement', () => {
  const row: RewardItem = { id: 'item', name: 'Cuaderno', photo_url: null, category: 'cuaderno', points_cost: 20, stock: 3, active: true }
  const form = new FormData()
  for (const [name, value] of Object.entries({ name: ' Cuaderno ', photo: '', category: 'cuaderno', cost: '25', stock: '1' })) form.set(name, value)
  assert.deepEqual(catalogPayload(form, row), {
    action: 'catalog', id: 'item', expectedStock: 3, name: 'Cuaderno', photo_url: null, category: 'cuaderno', points_cost: 25, stock: 1, active: false
  })
  assert.equal('expectedStock' in catalogPayload(form, null), false)
})

test('offers only transitions permitted by the redemption state machine', () => {
  assert.deepEqual(rewardDecisions('pending'), ['approved', 'rejected'])
  assert.deepEqual(rewardDecisions('approved'), ['delivered', 'rejected'])
  assert.deepEqual(rewardDecisions('delivered'), [])
})
