<script setup lang="ts">
import { Banknote, ChartColumn, ClipboardCheck, Factory, Package, QrCode as QrIcon, ShoppingCart, Truck } from 'lucide-vue-next'
import { blockers, contractProgress, STAGES } from '~/utils/domain'
import { canOpen } from '~/utils/access'
import { NuxtLink } from '#components'
import { TODAY } from '~/utils/seed'
const { state, role, user } = useErp()
const held = computed(() => blockers(state.value, TODAY))
const objects = computed(() => state.value.contracts.map(c => ({ ...c, p: contractProgress(state.value, c.id) })))
const count = (s: string) => state.value.items.filter(i => i.stage === s).length
const actions = computed(() => {
  const s = state.value
  const waiting = s.invoices.filter(i => i.status === 'pending').length
  const approved = s.invoices.filter(i => i.status === 'approved').length
  const shop = count('assembly') + count('weld') + count('paint')
  const list = {
    invoices: { to: '/supply', icon: ShoppingCart, title: role.value === 'director' ? 'Согласовать счета' : 'Счета поставщиков', text: role.value === 'director' ? (waiting ? `${plural(waiting, 'счёт ждёт', 'счёта ждут', 'счетов ждут')} решения` : 'Все счета решены') : `${plural(approved, 'счёт можно', 'счёта можно', 'счетов можно')} принять на склад` },
    acts: { to: '/finance', icon: Banknote, title: 'Собрать акт', text: 'Из отгруженных изделий' },
    report: { to: '/reports', icon: ChartColumn, title: 'Отчёт месяца', text: 'Выпуск по дням и участкам' },
    scan: { to: '/production', icon: QrIcon, title: 'Закрыть операцию', text: `${plural(shop, 'изделие', 'изделия', 'изделий')} в работе` },
    measure: { to: '/quality', icon: ClipboardCheck, title: 'Внести промер', text: `${plural(count('qc'), 'изделие ждёт', 'изделия ждут', 'изделий ждут')} контроля` },
    ship: { to: '/shipments', icon: Truck, title: 'Оформить рейс', text: `${plural(count('ready'), 'изделие готово', 'изделия готовы', 'изделий готово')}` },
    stock: { to: '/stock', icon: Package, title: 'Остатки склада', text: 'И чего не хватает по чертежам' },
  }
  return { director: [list.invoices, list.acts, list.report, list.scan], shop: [list.scan, list.ship, list.stock], qc: [list.measure, list.scan], supply: [list.invoices, list.stock, list.ship] }[role.value]
})
const feed = computed(() => state.value.entries.filter(e => !e.canceled).slice(0, 6))
</script>
<template>
  <section class="stack">
    <header><h1>{{ day(TODAY) }}</h1><p class="muted">{{ user }}, {{ ROLES[role].toLowerCase() }}</p></header>
    <ul class="actions"><li v-for="a in actions" :key="a.title"><NuxtLink :to="a.to" class="block act"><component :is="a.icon" :size="22" aria-hidden="true" /><span><b>{{ a.title }}</b><small>{{ a.text }}</small></span></NuxtLink></li></ul>
    <div class="two">
      <div class="stack">
        <section class="block"><h2>Что держит работу</h2>
          <ul v-if="held.length" class="held"><li v-for="b in held" :key="b.id"><component :is="canOpen(role, b.to) ? NuxtLink : 'div'" class="row" :to="canOpen(role, b.to) ? b.to : undefined"><span><b>{{ b.title }}</b><small>{{ b.text }}</small></span><span class="right"><b :class="{ err: b.days >= 4 }">{{ b.days ? plural(b.days, 'день', 'дня', 'дней') : 'сегодня' }}</b><small>ждём: {{ b.who }}</small></span></component></li></ul>
          <p v-else class="empty">Ничего не держит. Счета решены, брака нет, акты подписаны.</p>
        </section>
        <section class="block"><h2>Договоры</h2>
          <ul class="objects"><li v-for="o in objects" :key="o.id"><div class="head"><span><b>{{ o.name }}</b><small>{{ o.customer }}, срок {{ day(o.due) }}</small></span><span class="right"><b>{{ tons(o.p.ready) }} из {{ tons(o.p.total) }}</b><small>отгружено {{ tons(o.p.shipped) }}</small></span></div><div class="bar" role="img" :aria-label="`Готово ${tons(o.p.ready)}, отгружено ${tons(o.p.shipped)} из ${tons(o.p.total)}`"><i :style="{ width: `${o.p.ready / o.p.total * 100}%` }" /><i :style="{ width: `${o.p.shipped / o.p.total * 100}%` }" /></div></li></ul>
          <p class="small muted legend"><i />отгружено <i class="light" />принято контролем</p>
        </section>
      </div>
      <section class="block"><h2>Лента цеха</h2><ul class="feed"><li v-for="e in feed" :key="e.id"><NuxtLink :to="`/item?i=${e.itemId}`"><b>{{ e.itemId }}</b> {{ STAGES[e.op].toLowerCase() }}<template v-if="e.microns">, <span :class="{ err: e.result === 'defect' }">{{ e.microns }} мкм</span></template><small>{{ e.worker }}, {{ time(e.at) }}</small></NuxtLink></li></ul><NuxtLink to="/journal" class="link small">Весь журнал</NuxtLink></section>
    </div>
  </section>
</template>
<style scoped>
b { color: var(--head); font-weight: 650; } b.err { color: var(--err); } small { display: block; color: var(--muted); font-size: 13px; } a { text-decoration: none; }
.actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; } .act { display: flex; align-items: center; gap: 12px; height: 100%; min-height: 70px; padding: 12px 14px; transition: border-color 160ms var(--ease); } .act:hover { border-color: var(--primary); } .act svg { flex: none; color: var(--primary); }
.held, .objects, .feed { margin-top: 8px; } .held .row { display: flex; justify-content: space-between; gap: 16px; padding: 11px 0; } .held li + li, .objects li + li, .feed li + li { border-top: 1px solid var(--line); } .right { text-align: right; flex: none; }
.objects li { padding: 12px 0; display: grid; gap: 9px; } .legend { display: flex; align-items: center; gap: 7px; } .legend i { width: 10px; height: 10px; border-radius: 3px; background: var(--primary); } .legend .light { background: #8fb3b0; margin-left: 10px; }
.feed a { display: block; padding: 10px 0; }
@media (max-width: 599px) { .actions { grid-template-columns: 1fr 1fr; gap: 8px; } .act { flex-direction: column; align-items: flex-start; } .held .right small { max-width: 110px; } .objects .head { flex-wrap: nowrap; } }
</style>
