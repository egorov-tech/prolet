import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as d from '../app/utils/domain.ts'
import { createSeed, TODAY } from '../app/utils/seed.ts'

const at = `${TODAY}T10:00`
const stage = (s: d.State, id: string) => s.items.find(i => i.id === id)!.stage

test('изделие проходит цех, контроль, рейс и попадает в акт', () => {
  let s = createSeed()
  s = d.finishOperation(s, 'P31-04', 'Т', at)
  s = d.finishOperation(s, 'P31-04', 'Т', at)
  s = d.finishOperation(s, 'P31-04', 'Т', at)
  assert.equal(stage(s, 'P31-04'), 'qc')
  assert.throws(() => d.finishOperation(s, 'P31-04', 'Т', at))
  s = d.measure(s, 'P31-04', 110, 'Т', at)
  s = d.ship(s, ['P31-04'], 'А 1', 'Т', at)
  s = d.createAct(s, 'c3', at)
  assert.equal(s.acts[0]!.itemIds.length, 1)
  assert.throws(() => d.createAct(s, 'c3', at), /без акта/)
})

test('границы нормы: 80 и 140 проходят, 79 и 141 возвращают на покраску', () => {
  for (const [v, want] of [[80, 'ready'], [140, 'ready'], [79, 'paint'], [141, 'paint']] as const) assert.equal(stage(d.measure(createSeed(), 'F04-02', v, 'Т', at), 'F04-02'), want)
  for (const v of [0, -5, Number.NaN]) assert.throws(() => d.measure(createSeed(), 'F04-02', v, 'Т', at))
})

test('отмена возвращает операцию и оставляет запись в журнале', () => {
  const s = d.finishOperation(createSeed(), 'P31-04', 'Т', at)
  const id = s.entries[0]!.id
  const back = d.cancelEntry(s, id)
  assert.equal(stage(back, 'P31-04'), 'assembly')
  assert.equal(back.entries.length, s.entries.length)
  assert.equal(back.entries[0]!.canceled, true)
  assert.throws(() => d.cancelEntry(back, id))
})

test('нельзя отменить не последнюю запись и запись по отгруженному изделию', () => {
  const s = createSeed()
  const own = s.entries.filter(e => e.itemId === 'F04-02')
  assert.equal(d.canCancel(s, own[0]!.id), true)
  assert.equal(d.canCancel(s, own[1]!.id), false)
  assert.equal(d.canCancel(s, s.entries.find(e => e.itemId === 'K12-01')!.id), false)
})

test('в рейс идут только принятые изделия одного договора', () => {
  const s = createSeed()
  assert.throws(() => d.ship(s, ['F04-02'], 'А', 'Т', at), /принятые/)
  assert.throws(() => d.ship(s, ['K12-07', 'B07-05'], 'А', 'Т', at), /одного договора/)
  assert.throws(() => d.ship(s, ['K12-07'], ' ', 'Т', at), /машину/)
  assert.throws(() => d.ship(s, [], 'А', 'Т', at))
})

test('акт: аванс и удержание вычитаются из суммы', () => {
  const s = createSeed()
  const t = d.actTotals(s, 'c1', ['K12-01'])
  assert.deepEqual(t, { tons: 1.84, sum: 342240, advance: 102672, retention: 17112, toPay: 222456 })
})

test('приход по счёту поднимает остаток, отказ требует причину', () => {
  let s = createSeed()
  assert.throws(() => d.decideInvoice(s, 'i1', false), /причину/)
  assert.throws(() => d.receiveInvoice(s, 'i1'))
  s = d.decideInvoice(s, 'i1', true)
  assert.throws(() => d.decideInvoice(s, 'i1', true))
  s = d.receiveInvoice(s, 'i1')
  assert.equal(s.materials[0]!.stock, 11.7)
  assert.equal(s.materials[0]!.lastPrice, 84900)
  assert.equal(d.shortage(s.materials[0]!), 0)
})

test('список «что держит» пустеет, когда вопросы решены', () => {
  let s = createSeed()
  const list = d.blockers(s, TODAY)
  assert.equal(list.length, 4)
  assert.deepEqual(list.map(b => b.days), [...list.map(b => b.days)].sort((a, b) => b - a))
  s = d.decideInvoice(d.decideInvoice(s, 'i1', true), 'i2', true)
  s = d.signAct(s, 'А-12')
  s = d.finishOperation(s, 'F04-04', 'Т', at)
  assert.equal(d.blockers(s, TODAY).length, 0)
})

test('стартовые данные согласованы', () => {
  const s = createSeed()
  assert.equal(new Set(s.items.map(i => i.id)).size, s.items.length)
  for (const i of s.items) assert.equal(Boolean(i.shipmentId), i.stage === 'shipped', i.id)
  for (const e of s.entries) assert.ok(e.at < `${TODAY}T00:00`, `${e.itemId} ${e.at}`)
  assert.ok(s.entries.every((e, i) => !i || e.at <= s.entries[i - 1]!.at))
  for (const sh of s.shipments) for (const id of sh.itemIds) for (const e of s.entries.filter(x => x.itemId === id)) assert.ok(e.at < sh.at, `${id} отгружен раньше операции`)
  assert.ok(d.output(s, '2026-12').some(x => x.tons > 0))
})
