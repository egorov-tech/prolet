import type * as d from '~/utils/domain'
import { allowed, assertAllowed, type Action, type Role } from '~/utils/access'
import { createSeed, PEOPLE, TODAY } from '~/utils/seed'

export const ROLES: Record<Role, string> = { director: 'Директор', shop: 'Мастер цеха', qc: 'Контролёр', supply: 'Снабженец' }
const KEY = 'prolet-v1'

function load(): { state: d.State; role: Role } {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (Array.isArray(saved?.state?.items) && saved.role in ROLES) return saved
  }
  catch { /* повреждённое сохранение: начинаем с исходных данных */ }
  return { state: createSeed(), role: 'director' }
}
const data = ref(load())
const toast = ref<{ text: string; error: boolean } | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
watch(data, (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* хранилище закрыто: работаем до перезагрузки */ } }, { deep: false })

export function useErp() {
  const state = computed(() => data.value.state)
  const role = computed({ get: () => data.value.role, set: (r: Role) => { data.value = { ...data.value, role: r } } })
  const user = computed(() => PEOPLE[role.value])
  function say(text: string, error = false) { toast.value = { text, error }; clearTimeout(timer); timer = setTimeout(() => { toast.value = null }, 4500) }
  /** Единственный вход для изменений: сначала право, потом правило. Оно либо возвращает новое состояние, либо объясняет отказ. */
  function run(action: Action, change: (s: d.State) => d.State, done: string): boolean {
    try { assertAllowed(role.value, action); data.value = { ...data.value, state: change(data.value.state) }; say(done); return true }
    catch (e) { say(e instanceof Error ? e.message : 'Не удалось сохранить', true); return false }
  }
  const can = (action: Action) => allowed(role.value, action)
  const now = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`
  function reset() { data.value = { state: createSeed(), role: role.value }; say('Демо возвращено к началу') }
  return { state, role, user, toast, run, say, can, now, reset }
}
