import { actTotals, ROUTE, type Act, type Entry, type Item, type Shipment, type Stage, type State, type WorkStage } from './domain.ts'

/** Все компании, люди и числа вымышлены. «Сегодня» закреплено, чтобы демо выглядело одинаково в любой день. */
export const TODAY = '2026-12-29'
export const PEOPLE = { shop: 'Гордеев С.', qc: 'Лапина О.', supply: 'Минаев Р.', director: 'Ветров А.' } as const

const WELDERS = ['Гордеев С.', 'Сафин Т.', 'Рогов К.']
const OPS: WorkStage[] = ['assembly', 'weld', 'paint', 'qc']

const GROUPS: { contract: string; prefix: string; name: string; block: string; weight: number; area: number; plan: string; stages: Stage[] }[] = [
  { contract: 'c1', prefix: 'K12', name: 'Колонна', block: 'Ряд А', weight: 1840, area: 38, plan: '2026-12-26', stages: ['shipped', 'shipped', 'shipped', 'shipped', 'shipped', 'shipped', 'ready', 'ready'] },
  { contract: 'c1', prefix: 'F04', name: 'Ферма', block: 'Ось 1–6', weight: 2360, area: 52, plan: '2027-01-14', stages: ['ready', 'qc', 'qc', 'paint', 'weld', 'weld', 'assembly', 'assembly'] },
  { contract: 'c2', prefix: 'B07', name: 'Балка', block: 'Отметка +6,0', weight: 920, area: 21, plan: '2026-12-30', stages: ['shipped', 'shipped', 'shipped', 'shipped', 'ready', 'ready', 'paint', 'qc', 'weld'] },
  { contract: 'c2', prefix: 'S02', name: 'Связь', block: 'Отметка +6,0', weight: 310, area: 9, plan: '2027-01-12', stages: ['qc', 'paint', 'weld', 'assembly', 'assembly'] },
  { contract: 'c3', prefix: 'P31', name: 'Опора', block: 'Эстакада, секция 2', weight: 1420, area: 30, plan: '2027-01-20', stages: ['paint', 'weld', 'weld', 'assembly', 'assembly', 'assembly'] },
]

const shift = (days: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) - days * 864e5).toISOString().slice(0, 10)

export function createSeed(): State {
  const items: Item[] = []
  const draft: Omit<Entry, 'id'>[] = []
  let n = 0
  for (const g of GROUPS) {
    g.stages.forEach((stage, i) => {
      n++
      const id = `${g.prefix}-${String(i + 1).padStart(2, '0')}`
      items.push({ id, name: g.name, contractId: g.contract, block: g.block, weight: g.weight + (i % 3) * 20, area: g.area, stage, plan: g.plan })
      const passed = Math.min(ROUTE.indexOf(stage), OPS.length)
      // Чем дальше ушло изделие, тем раньше начали: операции идут через день, последняя не позже вчера.
      const last = 1 + ((n * 5) % 9) + (stage === 'shipped' ? 10 : 0)
      for (let k = 0; k < passed; k++) {
        const op = OPS[k]!
        const at = `${shift(last + (passed - 1 - k) * 2)}T${String(8 + ((n * 3 + k) % 9)).padStart(2, '0')}:${String((n * 17 + k * 11) % 60).padStart(2, '0')}`
        draft.push({ itemId: id, op, worker: op === 'qc' ? PEOPLE.qc : WELDERS[(n + k) % 3]!, at, result: 'done', ...(op === 'qc' ? { microns: 92 + ((n * 7) % 36) } : {}) })
      }
    })
  }
  // Один живой пример брака: ферма вернулась с контроля на покраску.
  draft.push({ itemId: 'F04-04', op: 'paint', worker: 'Рогов К.', at: `${shift(3)}T09:40`, result: 'done' })
  draft.push({ itemId: 'F04-04', op: 'qc', worker: PEOPLE.qc, at: `${shift(2)}T11:20`, microns: 61, result: 'defect' })

  const entries: Entry[] = draft.sort((a, b) => a.at.localeCompare(b.at)).map((e, i) => ({ ...e, id: i + 1 })).reverse()
  const pick = (contract: string) => items.filter(i => i.contractId === contract && i.stage === 'shipped').map(i => i.id)
  const [c1, c2] = [pick('c1'), pick('c2')]
  const shipments: Shipment[] = [
    { id: 'Р-103', at: `${shift(5)}T14:10`, vehicle: 'М 418 ТК 78', driver: 'Осипов В.', contractId: 'c1', itemIds: c1.slice(3) },
    { id: 'Р-102', at: `${shift(6)}T10:30`, vehicle: 'К 902 ОР 47', driver: 'Дементьев И.', contractId: 'c2', itemIds: c2 },
    { id: 'Р-101', at: `${shift(9)}T09:15`, vehicle: 'М 418 ТК 78', driver: 'Осипов В.', contractId: 'c1', itemIds: c1.slice(0, 3) },
  ]
  for (const s of shipments) for (const i of items) if (s.itemIds.includes(i.id)) i.shipmentId = s.id

  const base: State = {
    seq: 1000, items, entries, shipments, acts: [],
    contracts: [
      { id: 'c1', no: '41-26', customer: 'СК «Меридиан»', name: 'Каркас склада, 2-я очередь', rate: 186000, due: '2027-01-22', advancePct: 30, retentionPct: 5 },
      { id: 'c2', no: '47-26', customer: 'АО «Ладожский терминал»', name: 'Перекрытия корпуса Б', rate: 172000, due: '2027-01-18', advancePct: 40, retentionPct: 5 },
      { id: 'c3', no: '52-26', customer: 'ООО «Трассмонтаж»', name: 'Опоры эстакады', rate: 164000, due: '2027-02-05', advancePct: 20, retentionPct: 10 },
    ],
    materials: [
      { id: 'm1', name: 'Лист 10 мм, С345', unit: 'т', stock: 3.2, need: 11.4, lastPrice: 78400 },
      { id: 'm2', name: 'Двутавр 30Б1', unit: 'т', stock: 8.6, need: 7.1, lastPrice: 96200 },
      { id: 'm3', name: 'Грунт-эмаль, серая', unit: 'кг', stock: 140, need: 420, lastPrice: 312 },
      { id: 'm4', name: 'Проволока сварочная 1,2', unit: 'кг', stock: 260, need: 180, lastPrice: 196 },
      { id: 'm5', name: 'Болт М20×70, 8.8', unit: 'шт', stock: 1200, need: 2400, lastPrice: 41 },
    ],
    invoices: [
      { id: 'i1', no: '1184', supplier: 'ООО «Северный прокат»', materialId: 'm1', qty: 8.5, price: 84900, since: shift(4), status: 'pending' },
      { id: 'i2', no: '562', supplier: 'ООО «Колорит-Пром»', materialId: 'm3', qty: 300, price: 305, since: shift(1), status: 'pending' },
      { id: 'i3', no: '2077', supplier: 'ТД «Метизный двор»', materialId: 'm5', qty: 1200, price: 40, since: shift(6), status: 'approved' },
      { id: 'i4', no: '1139', supplier: 'ООО «Северный прокат»', materialId: 'm2', qty: 4, price: 96200, since: shift(17), status: 'received' },
    ],
  }
  const act = (id: string, contractId: string, itemIds: string[], at: string, status: Act['status']): Act => {
    const { sum, advance, retention, toPay } = actTotals(base, contractId, itemIds)
    for (const i of items) if (itemIds.includes(i.id)) i.actId = id
    return { id, at, contractId, itemIds, sum, advance, retention, toPay, status }
  }
  base.acts = [act('А-12', 'c2', c2, shift(5), 'review'), act('А-11', 'c1', c1.slice(0, 3), shift(8), 'signed')]
  return base
}
