import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStore } from '../app/utils/store.ts'

const seed = () => ({ list: ['a'] })
const setup = () => {
  const map = new Map<string, string>()
  const box = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v) } }
  return { map, tab: () => createStore(() => box, 'k', seed, s => Array.isArray(s?.list)) }
}

test('старая вкладка замечает чужую запись и получает свежие данные', () => {
  const { tab } = setup(), one = tab(), two = tab()
  one.load(); two.load()
  one.save({ list: ['a', 'b'] })
  assert.equal(one.stale(), false)
  assert.equal(two.stale(), true)
  assert.deepEqual(two.load(), { list: ['a', 'b'] })
  assert.equal(two.stale(), false)
})

test('сохранение прежнего формата читается, повреждённое заменяется исходным', () => {
  const { map, tab } = setup()
  map.set('k', JSON.stringify({ state: { list: ['old'] }, role: 'shop' }))
  assert.deepEqual(tab().load(), { list: ['old'] })
  for (const bad of ['{', '{}', 'null', '{"state":{"list":1}}']) { map.set('k', bad); assert.deepEqual(tab().load(), seed()) }
})

test('закрытое хранилище не мешает работать', () => {
  const store = createStore(() => { throw new Error('закрыто') }, 'k', seed, () => true)
  assert.deepEqual(store.load(), seed())
  store.save({ list: ['b'] })
  assert.equal(store.stale(), false)
})
