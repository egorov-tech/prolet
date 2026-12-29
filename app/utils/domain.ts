/** Правила учёта. Без Vue и хранилища: каждая функция берёт состояние и возвращает новое. */
export type Stage = 'assembly' | 'weld' | 'paint' | 'qc' | 'ready' | 'shipped'
export type WorkStage = 'assembly' | 'weld' | 'paint' | 'qc'

export interface Item { id: string; name: string; contractId: string; block: string; weight: number; area: number; stage: Stage; plan: string; shipmentId?: string; actId?: string }
export interface Entry { id: number; itemId: string; op: WorkStage; worker: string; at: string; microns?: number; result: 'done' | 'defect'; canceled?: boolean }
export interface Contract { id: string; no: string; customer: string; name: string; rate: number; due: string; advancePct: number; retentionPct: number }
export interface Shipment { id: string; at: string; vehicle: string; driver: string; contractId: string; itemIds: string[] }
export interface Act { id: string; at: string; contractId: string; itemIds: string[]; sum: number; advance: number; retention: number; toPay: number; status: 'review' | 'signed' }
export interface Material { id: string; name: string; unit: string; stock: number; need: number; lastPrice: number }
export interface Invoice { id: string; no: string; supplier: string; materialId: string; qty: number; price: number; since: string; status: 'pending' | 'approved' | 'rejected' | 'received'; note?: string }
export interface State { seq: number; items: Item[]; entries: Entry[]; contracts: Contract[]; shipments: Shipment[]; acts: Act[]; materials: Material[]; invoices: Invoice[] }

export const STAGES: Record<Stage, string> = { assembly: 'Сборка', weld: 'Сварка', paint: 'Покраска', qc: 'Контроль', ready: 'Готово к отгрузке', shipped: 'Отгружено' }
export const ROUTE: Stage[] = ['assembly', 'weld', 'paint', 'qc', 'ready', 'shipped']
/** Норма толщины покрытия, мкм. */
export const NORM = { min: 80, max: 140 } as const

export const nextStage = (s: Stage): Stage => ROUTE[Math.min(ROUTE.indexOf(s) + 1, ROUTE.length - 1)]!
export const inNorm = (microns: number) => microns >= NORM.min && microns <= NORM.max
const round = (n: number) => Math.round(n * 100) / 100

function item(state: State, id: string): Item {
  const found = state.items.find(i => i.id === id)
  if (!found) throw new Error(`Изделия ${id} нет в учёте`)
  return found
}
const patch = <T extends { id: string | number }>(list: T[], id: T['id'], change: Partial<T>) => list.map(x => (x.id === id ? { ...x, ...change } : x))

/** Рабочий закрывает текущую операцию. Контроль закрывается только промером. */
export function finishOperation(state: State, itemId: string, worker: string, at: string): State {
  const it = item(state, itemId)
  if (it.stage !== 'assembly' && it.stage !== 'weld' && it.stage !== 'paint') throw new Error('Сейчас по изделию нет операции цеха')
  const entry: Entry = { id: state.seq, itemId, op: it.stage, worker, at, result: 'done' }
  return { ...state, seq: state.seq + 1, items: patch(state.items, itemId, { stage: nextStage(it.stage) }), entries: [entry, ...state.entries] }
}

/** Промер покрытия. Вне нормы изделие возвращается на покраску. */
export function measure(state: State, itemId: string, microns: number, worker: string, at: string): State {
  const it = item(state, itemId)
  if (it.stage !== 'qc') throw new Error('Изделие ещё не на контроле')
  if (!Number.isFinite(microns) || microns <= 0) throw new Error('Введите толщину в микронах')
  const ok = inNorm(microns)
  const entry: Entry = { id: state.seq, itemId, op: 'qc', worker, at, microns, result: ok ? 'done' : 'defect' }
  return { ...state, seq: state.seq + 1, items: patch(state.items, itemId, { stage: ok ? 'ready' : 'paint' }), entries: [entry, ...state.entries] }
}

/** Отменить можно только последнюю запись по изделию, пока его не отгрузили. Сама запись остаётся в журнале. */
export function canCancel(state: State, entryId: number): boolean {
  const entry = state.entries.find(e => e.id === entryId)
  if (!entry || entry.canceled) return false
  if (item(state, entry.itemId).stage === 'shipped') return false
  return state.entries.filter(e => e.itemId === entry.itemId && !e.canceled).every(e => e.id <= entryId)
}
export function cancelEntry(state: State, entryId: number): State {
  if (!canCancel(state, entryId)) throw new Error('Эту запись уже нельзя отменить')
  const entry = state.entries.find(e => e.id === entryId)!
  return { ...state, items: patch(state.items, entry.itemId, { stage: entry.op }), entries: patch(state.entries, entryId, { canceled: true }) }
}

export function ship(state: State, itemIds: string[], vehicle: string, driver: string, at: string): State {
  if (!itemIds.length) throw new Error('Выберите изделия')
  if (!vehicle.trim() || !driver.trim()) throw new Error('Укажите машину и водителя')
  const picked = itemIds.map(id => item(state, id))
  if (picked.some(i => i.stage !== 'ready')) throw new Error('Отгрузить можно только изделия, принятые контролем')
  if (new Set(picked.map(i => i.contractId)).size > 1) throw new Error('В одном рейсе изделия одного договора')
  const shipment: Shipment = { id: `Р-${state.seq}`, at, vehicle: vehicle.trim(), driver: driver.trim(), contractId: picked[0]!.contractId, itemIds }
  return { ...state, seq: state.seq + 1, shipments: [shipment, ...state.shipments], items: state.items.map(i => (itemIds.includes(i.id) ? { ...i, stage: 'shipped', shipmentId: shipment.id } : i)) }
}

export const actable = (state: State, contractId: string) => state.items.filter(i => i.contractId === contractId && i.stage === 'shipped' && !i.actId)
export function actTotals(state: State, contractId: string, itemIds: string[]) {
  const contract = state.contracts.find(c => c.id === contractId)
  if (!contract) throw new Error('Договор не найден')
  const tons = itemIds.reduce((s, id) => s + item(state, id).weight, 0) / 1000
  const sum = round(tons * contract.rate)
  const advance = round(sum * contract.advancePct / 100)
  const retention = round(sum * contract.retentionPct / 100)
  return { tons: round(tons), sum, advance, retention, toPay: round(sum - advance - retention) }
}
/** Акт собирается из отгруженных изделий, которые ещё не попали ни в один акт. */
export function createAct(state: State, contractId: string, at: string): State {
  const ids = actable(state, contractId).map(i => i.id)
  if (!ids.length) throw new Error('По договору нет отгруженных изделий без акта')
  const { sum, advance, retention, toPay } = actTotals(state, contractId, ids)
  const act: Act = { id: `А-${state.seq}`, at, contractId, itemIds: ids, sum, advance, retention, toPay, status: 'review' }
  return { ...state, seq: state.seq + 1, acts: [act, ...state.acts], items: state.items.map(i => (ids.includes(i.id) ? { ...i, actId: act.id } : i)) }
}
export const signAct = (state: State, id: string): State => ({ ...state, acts: patch(state.acts, id, { status: 'signed' }) })

export function decideInvoice(state: State, id: string, approve: boolean, note = ''): State {
  const inv = state.invoices.find(i => i.id === id)
  if (!inv || inv.status !== 'pending') throw new Error('Счёт уже согласован или отклонён')
  if (!approve && !note.trim()) throw new Error('Напишите причину, чтобы снабжение знало, что исправить')
  return { ...state, invoices: patch(state.invoices, id, { status: approve ? 'approved' : 'rejected', note: note.trim() || undefined }) }
}
/** Приход: остаток растёт, цена счёта становится последней. */
export function receiveInvoice(state: State, id: string): State {
  const inv = state.invoices.find(i => i.id === id)
  if (!inv || inv.status !== 'approved') throw new Error('Принять можно только согласованный счёт')
  const m = state.materials.find(x => x.id === inv.materialId)!
  return { ...state, invoices: patch(state.invoices, id, { status: 'received' }), materials: patch(state.materials, m.id, { stock: round(m.stock + inv.qty), lastPrice: inv.price }) }
}
export const shortage = (m: Material) => Math.max(0, round(m.need - m.stock))

export function contractProgress(state: State, contractId: string) {
  const list = state.items.filter(i => i.contractId === contractId)
  const weight = (f: (i: Item) => boolean) => round(list.filter(f).reduce((s, i) => s + i.weight, 0) / 1000)
  const paid = state.acts.filter(a => a.contractId === contractId && a.status === 'signed').reduce((s, a) => s + a.toPay, 0)
  const waiting = state.acts.filter(a => a.contractId === contractId && a.status === 'review').reduce((s, a) => s + a.toPay, 0)
  return { total: weight(() => true), ready: weight(i => i.stage === 'ready' || i.stage === 'shipped'), shipped: weight(i => i.stage === 'shipped'), items: list.length, toPay: round(paid), waiting: round(waiting) }
}

export interface Blocker { id: string; title: string; text: string; who: string; days: number; to: string }
const daysBetween = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 864e5))
/** Что держит работу: счета без решения, брак после контроля и акты без подписи. */
export function blockers(state: State, today: string): Blocker[] {
  const invoices = state.invoices.filter(i => i.status === 'pending').map((i): Blocker => {
    const m = state.materials.find(x => x.id === i.materialId)!
    return { id: i.id, title: `Счёт ${i.no}`, text: `${m.name}: не хватает ${shortage(m).toLocaleString('ru-RU')}\u00a0${m.unit}`, who: 'Директор', days: daysBetween(i.since, today), to: '/supply' }
  })
  const defects = state.items.flatMap((i): Blocker[] => {
    const last = state.entries.find(e => e.itemId === i.id && !e.canceled)
    return last?.result === 'defect' ? [{ id: i.id, title: `${i.name} ${i.id}`, text: `Покрытие ${last.microns} мкм, нужно ${NORM.min}–${NORM.max}`, who: 'Участок покраски', days: daysBetween(last.at, today), to: `/item?i=${i.id}` }] : []
  })
  const acts = state.acts.filter(a => a.status === 'review').map((a): Blocker => ({ id: a.id, title: `Акт ${a.id}`, text: 'Заказчик ещё не подписал', who: 'Заказчик', days: daysBetween(a.at, today), to: '/finance' }))
  return [...invoices, ...defects, ...acts].sort((a, b) => b.days - a.days)
}

/** Выпуск по дням: тонны, принятые контролем. */
export function output(state: State, month: string) {
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
  const result = Array.from({ length: days }, (_, i) => ({ day: i + 1, tons: 0 }))
  for (const e of state.entries) if (e.op === 'qc' && e.result === 'done' && !e.canceled && e.at.startsWith(month)) result[Number(e.at.slice(8, 10)) - 1]!.tons += item(state, e.itemId).weight / 1000
  return result.map(d => ({ ...d, tons: round(d.tons) }))
}
