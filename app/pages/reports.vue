<script setup lang="ts">
import { inNorm, output, STAGES, type Stage } from '~/utils/domain'
import { TODAY } from '~/utils/seed'
const { state } = useErp()
const view = ref<'chart' | 'table'>('chart')
const rows = computed(() => output(state.value, TODAY.slice(0, 7)))
const max = computed(() => Math.max(2, Math.ceil(Math.max(...rows.value.map(r => r.tons)))))
const total = computed(() => rows.value.reduce((s, r) => s + r.tons, 0))
const checks = computed(() => state.value.entries.filter(e => e.op === 'qc' && !e.canceled))
const defects = computed(() => checks.value.filter(e => !inNorm(e.microns ?? 0)).length)
const load = computed(() => (['assembly', 'weld', 'paint', 'qc'] as Stage[]).map(s => { const l = state.value.items.filter(i => i.stage === s); return { s, n: l.length, t: l.reduce((a, i) => a + i.weight, 0) / 1000 } }))
const top = computed(() => Math.max(1, ...load.value.map(l => l.t)))
</script>
<template>
  <section class="stack"><header><h1>Отчёт за декабрь</h1><p class="muted">Считается из журнала работ, отдельно ничего вносить не надо</p></header>
    <div class="kpi"><div class="block"><p class="small muted">Принято контролем</p><p class="v">{{ tons(total) }}</p></div><div class="block"><p class="small muted">Промеров</p><p class="v">{{ checks.length }}</p></div><div class="block"><p class="small muted">Вернули на покраску</p><p class="v">{{ defects }}</p></div></div>
    <section class="block"><div class="head"><h2>Выпуск по дням, тонн</h2><div class="seg" role="group" aria-label="Вид"><button type="button" :aria-pressed="view === 'chart'" @click="view = 'chart'">График</button><button type="button" :aria-pressed="view === 'table'" @click="view = 'table'">Таблица</button></div></div>
      <div v-if="view === 'chart'" class="plot" role="img" :aria-label="`Выпуск по дням, всего ${tons(total)}`"><div class="y small muted"><span>{{ max }}</span><span>{{ (max / 2).toLocaleString('ru-RU') }}</span><span>0</span></div><div class="cols"><div v-for="r in rows" :key="r.day" :title="`${r.day} декабря: ${tons(r.tons)}`"><i :style="{ height: `${r.tons / max * 100}%` }" /><small :class="{ show: r.day === 1 || r.day % 5 === 0 }">{{ r.day }}</small></div></div></div>
      <table v-else class="table tb"><tbody><tr v-for="r in rows.filter(x => x.tons)" :key="r.day"><td>{{ r.day }} декабря</td><td class="num"><b>{{ tons(r.tons) }}</b></td></tr></tbody></table></section>
    <section class="block"><h2>Что сейчас на участках</h2><ul class="load"><li v-for="l in load" :key="l.s"><span>{{ STAGES[l.s] }}</span><div class="bar"><i /><i :style="{ width: `${l.t / top * 100}%` }" /></div><b>{{ tons(l.t) }}</b><span class="muted small">{{ plural(l.n, 'изделие', 'изделия', 'изделий') }}</span></li></ul></section>
  </section>
</template>
<style scoped>
.kpi { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 12px; } .v { font-size: 28px; font-weight: 650; color: var(--head); line-height: 1.25; } .seg { display: flex; padding: 3px; border-radius: 10px; background: var(--soft); } .seg button { min-height: 32px; padding: 0 12px; border: 0; border-radius: 8px; background: none; font-size: 14px; cursor: pointer; } .seg [aria-pressed='true'] { background: #fff; font-weight: 600; }
.plot { display: grid; grid-template-columns: 28px 1fr; margin-top: 18px; } .y { display: flex; flex-direction: column; justify-content: space-between; height: 200px; } .y span { line-height: 1; } .cols { display: grid; grid-template-columns: repeat(31, 1fr); gap: 3px; height: 200px; margin-bottom: 24px; background: linear-gradient(var(--line), var(--line)) 0 0/100% 1px no-repeat, linear-gradient(var(--line), var(--line)) 0 50%/100% 1px no-repeat, linear-gradient(var(--line), var(--line)) 0 100%/100% 1px no-repeat; } .cols > div { position: relative; display: flex; align-items: flex-end; } .cols i { width: 100%; background: var(--primary); border-radius: 3px 3px 0 0; } .cols small { position: absolute; bottom: -22px; left: 50%; transform: translateX(-50%); font-size: 12px; color: var(--muted); visibility: hidden; } .cols small.show { visibility: visible; }
.load { margin-top: 10px; } .load li { display: grid; grid-template-columns: 90px 1fr 60px 90px; gap: 14px; align-items: center; padding: 9px 0; } .load b { color: var(--head); text-align: right; } .tb { margin-top: 12px; } @media (max-width: 599px) { .kpi { grid-template-columns: 1fr 1fr; } .kpi > :first-child { grid-column: 1 / -1; } .load li { grid-template-columns: 74px 1fr 54px; } .load .small { display: none; } }
</style>
