import type * as d from '~/utils/domain'
import { allowed, assertAllowed, type Action, type Role } from '~/utils/access'
import { createSeed, PEOPLE, TODAY } from '~/utils/seed'

export const ROLES: Record<Role, string> = { director: 'Директор', shop: 'Мастер цеха', qc: 'Контролёр', supply: 'Снабженец' }
const KEY = 'prolet-v1', ROLE_KEY = 'prolet-role'

const store = createStore<d.State>(() => localStorage, KEY, createSeed, s => Array.isArray(s?.items))
const data = shallowRef(store.load())
const current = ref<Role>(loadRole(ROLE_KEY, KEY, ROLES, 'director'))
const toast = ref<{ text: string; error: boolean } | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
if (import.meta.client) window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) data.value = store.load() })

export function useErp() {
  const state = computed(() => data.value)
  const role = computed({ get: () => current.value, set: (r: Role) => { current.value = r; saveRole(ROLE_KEY, r) } })
  const user = computed(() => PEOPLE[role.value])
  function say(text: string, error = false) { toast.value = { text, error }; clearTimeout(timer); timer = setTimeout(() => { toast.value = null }, 4500) }
  /** Единственный вход для изменений: право, свежесть данных, правило. Любое из них может объяснить отказ. */
  function run(action: Action, change: (s: d.State) => d.State, done: string): boolean {
    try {
      assertAllowed(role.value, action)
      if (store.stale()) { data.value = store.load(); throw new Error('Данные изменились в другой вкладке. Мы их обновили, проверьте и повторите') }
      data.value = change(data.value); store.save(data.value); say(done); return true
    }
    catch (e) { say(e instanceof Error ? e.message : 'Не удалось сохранить', true); return false }
  }
  const can = (action: Action) => allowed(role.value, action)
  const now = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`
  function reset() { data.value = createSeed(); store.save(data.value); say('Демо возвращено к началу') }
  return { state, role, user, toast, run, say, can, now, reset }
}
