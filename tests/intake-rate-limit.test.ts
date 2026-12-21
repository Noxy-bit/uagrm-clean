import assert from 'node:assert/strict'
import test from 'node:test'
import { createIntakeRateLimit } from '../src/modules/report/lib/intakeRateLimit'

test('report intake isolates address limits and resets after the window', () => {
  const { byAddress: take } = createIntakeRateLimit()
  for (let i = 0; i < 6; i++) assert.equal(take('192.0.2.1', 1000), 0)
  assert.equal(take('192.0.2.1', 2000), 59)
  assert.equal(take('192.0.2.2', 2000), 0)
  assert.equal(take('192.0.2.1', 61000), 0)
})

test('only validated reports consume the shared intake budget', () => {
  const take = createIntakeRateLimit()
  for (let i = 0; i < 100; i++) assert.equal(take.byAddress(null, 1000), 0)
  for (let i = 0; i < 60; i++) assert.equal(take.validated(1000), 0)
  assert.equal(take.validated(1000), 60)
  assert.equal(take.byAddress('192.0.2.2', 1000), 0)
})
