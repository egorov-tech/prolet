import type { Entry } from './domain.ts'

export type Role = 'director' | 'shop' | 'qc' | 'supply'
export type Action = 'finish' | 'measure' | 'ship' | 'act' | 'decide' | 'receive'

/** Кто что делает. Меню, кнопки и запись читают одну таблицу, поэтому разойтись не могут. */
export const ACCESS: Record<Action, Role[]> = {
  finish: ['shop', 'director'],
  measure: ['qc', 'director'],
  ship: ['shop', 'supply', 'director'],
  act: ['director'],
  decide: ['director'],
  receive: ['supply', 'director'],
}
const HOLDER: Record<Action, string> = { finish: 'мастер цеха', measure: 'контролёр', ship: 'мастер или снабженец', act: 'директор', decide: 'директор', receive: 'снабженец' }

export const allowed = (role: Role, action: Action) => ACCESS[action].includes(role)
/** Отменяет тот, кто вправе сделать саму запись: мастер не снимет брак, который нашёл контроль. */
export const cancelAction = (entry: Pick<Entry, 'op'>): Action => (entry.op === 'qc' ? 'measure' : 'finish')
export function assertAllowed(role: Role, action: Action): void {
  if (!allowed(role, action)) throw new Error(`Это делает ${HOLDER[action]}`)
}
