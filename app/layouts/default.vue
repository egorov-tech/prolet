<script setup lang="ts">
import { ACCESS } from '~/utils/access'
import { Banknote, ChartColumn, ClipboardCheck, Factory, House, LayoutGrid, NotebookText, Package, RotateCcw, ShoppingCart, Truck, X } from 'lucide-vue-next'
const { role, user, toast, reset, state } = useErp()
const route = useRoute()
const more = ref(false)
const all: { to: string; label: string; short?: string; icon: typeof House; roles?: Role[] }[] = [
  { to: '/', label: 'Главная', icon: House },
  { to: '/production', label: 'Производство', short: 'Цех', icon: Factory },
  { to: '/quality', label: 'Контроль', icon: ClipboardCheck, roles: ACCESS.measure },
  { to: '/journal', label: 'Журнал работ', short: 'Журнал', icon: NotebookText },
  { to: '/shipments', label: 'Отгрузки', short: 'Рейсы', icon: Truck, roles: ACCESS.ship },
  { to: '/supply', label: 'Счета', icon: ShoppingCart, roles: ACCESS.receive },
  { to: '/stock', label: 'Склад', icon: Package, roles: ['director', 'supply', 'shop'] },
  { to: '/finance', label: 'Договоры и акты', short: 'Акты', icon: Banknote, roles: ACCESS.act },
  { to: '/reports', label: 'Отчёт месяца', short: 'Отчёт', icon: ChartColumn, roles: ['director'] },
]
const items = computed(() => all.filter(i => !i.roles || i.roles.includes(role.value)))
const tabs = computed(() => items.value.length > 5 ? items.value.slice(0, 4) : items.value)
const rest = computed(() => items.value.slice(tabs.value.length))
const pending = computed(() => state.value.invoices.filter(i => i.status === 'pending').length)
const active = (to: string) => route.path.replace(/\/$/, '') === to.replace(/\/$/, '') || (to === '/production' && route.path.startsWith('/item'))
watch(role, () => { if (!items.value.some(i => active(i.to))) navigateTo('/') })
watch(() => route.fullPath, () => { more.value = false })
</script>
<template>
  <div class="shell">
    <aside class="side">
      <NuxtLink to="/" class="brand"><BrandMark /><span><b>Пролёт</b><small>демо ERP для завода</small></span></NuxtLink>
      <nav aria-label="Разделы">
        <NuxtLink v-for="i in items" :key="i.to" :to="i.to" class="nav" :class="{ on: active(i.to) }" :aria-current="active(i.to) ? 'page' : undefined"><component :is="i.icon" :size="20" aria-hidden="true" />{{ i.label }}<b v-if="i.to === '/supply' && pending" class="count" :aria-label="`Ждут решения: ${pending}`">{{ pending }}</b></NuxtLink>
      </nav>
      <div class="who">
        <label class="field">Вы смотрите как<select v-model="role"><option v-for="(name, r) in ROLES" :key="r" :value="r">{{ name }}</option></select></label>
        <p class="small muted">{{ user }}</p>
        <button class="link small reset" type="button" @click="reset"><RotateCcw :size="14" aria-hidden="true" />Вернуть демо к началу</button>
      </div>
    </aside>
    <header class="top"><NuxtLink to="/" aria-label="На главную"><BrandMark /></NuxtLink><label class="field role"><span class="sr">Роль</span><select v-model="role" aria-label="Роль"><option v-for="(name, r) in ROLES" :key="r" :value="r">{{ name }}</option></select></label></header>
    <main><slot /><p class="demo small muted">Демо. Компании, люди и числа вымышлены, данные хранятся только в вашем браузере.</p></main>
    <nav class="tabs" aria-label="Разделы">
      <NuxtLink v-for="i in tabs" :key="i.to" :to="i.to" :class="{ on: active(i.to) }"><component :is="i.icon" :size="20" aria-hidden="true" />{{ i.short ?? i.label }}</NuxtLink>
      <button v-if="rest.length" type="button" :class="{ on: more || rest.some(i => active(i.to)) }" :aria-expanded="more" @click="more = !more"><LayoutGrid :size="20" aria-hidden="true" />Ещё</button>
    </nav>
    <div v-if="more" class="scrim" @click.self="more = false" @keydown.esc="more = false"><nav class="sheet" aria-label="Другие разделы"><NuxtLink v-for="i in rest" :key="i.to" :to="i.to"><component :is="i.icon" :size="22" aria-hidden="true" />{{ i.label }}</NuxtLink><button type="button" @click="reset(); more = false"><RotateCcw :size="22" aria-hidden="true" />Начать заново</button></nav></div>
    <div v-if="toast" class="toast" :class="{ bad: toast.error }" role="status">{{ toast.text }}<button type="button" aria-label="Закрыть" @click="toast = null"><X :size="16" /></button></div>
  </div>
</template>
<style scoped>
.side { position: fixed; inset: 16px auto 16px 16px; width: 240px; display: none; flex-direction: column; gap: 18px; padding: 16px 12px; border-radius: 22px; background: rgb(255 255 255 / .6); border: 1px solid rgb(255 255 255 / .85); overflow: auto; }
.brand { display: flex; align-items: center; gap: 10px; text-decoration: none; padding: 0 4px; } .brand span { display: grid; line-height: 1.2; } .brand b { font-size: 17px; color: var(--head); } .brand small { color: var(--muted); font-size: 12px; }
.side nav { display: grid; gap: 3px; } .nav { min-height: 40px; display: flex; align-items: center; gap: 11px; padding: 0 12px; border-radius: 12px; text-decoration: none; font-size: 14px; font-weight: 500; transition: background-color 160ms var(--ease); } .nav:hover { background: var(--soft); } .nav.on { background: var(--tint); color: var(--primary); font-weight: 600; }
.count { margin-left: auto; min-width: 20px; height: 20px; padding: 0 6px; display: grid; place-items: center; border-radius: 10px; background: var(--primary); color: #fff; font-size: 12px; }
.who { margin-top: auto; display: grid; gap: 8px; padding: 14px 4px 0; border-top: 1px solid var(--line); } .reset { display: flex; align-items: center; gap: 6px; }
.top { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 12px; background: rgb(250 252 252 / .92); border-bottom: 1px solid var(--line); } .top a { display: grid; } .role { width: 180px; } .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
main { padding: 16px 12px 104px; } .demo { margin-top: 20px; }
.tabs { position: fixed; z-index: 30; inset: auto 12px calc(10px + env(safe-area-inset-bottom)); display: flex; padding: 4px; border-radius: 18px; background: #fafcfc; border: 1px solid var(--line); } .tabs > * { flex: 1; min-width: 0; min-height: 48px; display: grid; justify-items: center; align-content: center; gap: 2px; border: 0; border-radius: 14px; background: none; color: var(--muted); font-size: 12px; font-weight: 500; text-decoration: none; } .tabs .on { background: var(--tint); color: var(--primary); }
.scrim { position: fixed; inset: 0; z-index: 25; background: rgb(12 38 39 / .35); } .sheet { position: absolute; inset: auto 12px calc(82px + env(safe-area-inset-bottom)); display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 12px; border-radius: 18px; background: #fbfdfc; } .sheet > * { display: grid; justify-items: center; align-content: center; gap: 6px; min-height: 76px; padding: 6px; border: 0; border-radius: 12px; background: var(--soft); font-size: 13px; font-weight: 600; text-align: center; text-decoration: none; }
.toast { position: fixed; z-index: 50; left: 50%; bottom: 92px; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; width: max-content; max-width: calc(100vw - 24px); padding: 12px 14px 12px 16px; border-radius: 12px; background: var(--head); color: #fff; font-weight: 500; } .toast.bad { background: var(--err); } .toast button { border: 0; background: none; color: inherit; display: grid; padding: 4px; cursor: pointer; }
@media (min-width: 1000px) { .side { display: flex; } .top, .tabs, .scrim { display: none; } main { margin-left: 272px; padding: 24px 24px 32px 0; } .toast { bottom: 28px; } }
</style>
