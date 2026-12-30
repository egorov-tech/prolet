import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ACCESS, allowed, assertAllowed, cancelAction, type Action, type Role } from '../app/utils/access.ts'

test('каждый делает только своё, директор может всё', () => {
  const own: Record<Exclude<Role, 'director'>, Action[]> = { shop: ['finish', 'ship'], qc: ['measure'], supply: ['ship', 'receive'] }
  for (const action of Object.keys(ACCESS) as Action[]) {
    assert.equal(allowed('director', action), true)
    for (const role of ['shop', 'qc', 'supply'] as const) assert.equal(allowed(role, action), own[role].includes(action), `${role}: ${action}`)
  }
})

test('отказ называет, кто это делает', () => {
  assert.throws(() => assertAllowed('shop', 'measure'), /контролёр/)
  assert.throws(() => assertAllowed('supply', 'decide'), /директор/)
  assert.doesNotThrow(() => assertAllowed('qc', 'measure'))
})

test('мастер не отменит брак контроля, контролёр не отменит операцию цеха', () => {
  assert.equal(allowed('shop', cancelAction({ op: 'qc' })), false)
  assert.equal(allowed('qc', cancelAction({ op: 'qc' })), true)
  assert.equal(allowed('qc', cancelAction({ op: 'paint' })), false)
  assert.equal(allowed('shop', cancelAction({ op: 'paint' })), true)
})
