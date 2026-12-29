<script setup lang="ts">
import { STAGES, type Stage } from '~/utils/domain'
import { TODAY } from '~/utils/seed'
const { state } = useErp()
const q = ref(''), contract = ref(''), stage = ref<Stage | ''>('')
const base = computed(() => state.value.items.filter(i => (!contract.value || i.contractId === contract.value) && (!q.value || `${i.id} ${i.name} ${i.block}`.toLowerCase().includes(q.value.trim().toLowerCase()))))
// Отгруженное внизу: в работе важнее то, что ещё в цехе.
const rows = computed(() => base.value.filter(i => !stage.value || i.stage === stage.value).sort((a, b) => Number(a.stage === 'shipped') - Number(b.stage === 'shipped') || a.plan.localeCompare(b.plan)))
const lanes = computed(() => (Object.keys(STAGES) as Stage[]).map(s => ({ s, name: STAGES[s], n: base.value.filter(i => i.stage === s).length })))
const customer = (id: string) => state.value.contracts.find(c => c.id === id)!
const late = (i: { plan: string; stage: Stage }) => i.plan < TODAY && i.stage !== 'shipped'
</script>
<template>
  <section class="stack">
    <header><h1>Производство</h1><p class="muted">Каждое изделие с биркой: где оно сейчас и что с ним делали</p></header>
    <div class="lanes" role="group" aria-label="Участок"><button v-for="l in lanes" :key="l.s" type="button" :aria-pressed="stage === l.s" @click="stage = stage === l.s ? '' : l.s"><b>{{ l.n }}</b>{{ l.name }}</button></div>
    <div class="block filters"><label class="field">Изделие<input v-model="q" type="search" placeholder="Номер, название, ось"></label><label class="field">Договор<select v-model="contract"><option value="">Все договоры</option><option v-for="c in state.contracts" :key="c.id" :value="c.id">{{ c.no }}, {{ c.name }}</option></select></label></div>
    <div class="block">
      <table v-if="rows.length" class="table cards"><thead><tr><th>Изделие</th><th>Где сейчас</th><th>Договор</th><th>Место на объекте</th><th class="num">Масса</th><th class="num">План</th></tr></thead>
        <tbody><tr v-for="i in rows" :key="i.id" class="click" @click="navigateTo(`/item?i=${i.id}`)"><td><NuxtLink :to="`/item?i=${i.id}`" class="link" @click.stop>{{ i.name }} {{ i.id }}</NuxtLink></td><td><StageTag :item="i" /></td><td class="muted full">{{ customer(i.contractId).name }}</td><td class="muted blk">{{ i.block }}</td><td class="num">{{ i.weight.toLocaleString('ru-RU') }} кг</td><td class="num nowrap pl"><span :class="{ err: late(i) }">{{ late(i) ? 'опаздывает, ' : '' }}{{ day(i.plan) }}</span></td></tr></tbody></table>
      <p v-else class="empty">Таких изделий нет. <button class="link" type="button" @click="q = ''; contract = ''; stage = ''">Сбросить фильтры</button></p>
    </div>
  </section>
</template>
<style scoped>
.lanes { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0; border-radius: 14px; overflow: hidden; border: 1px solid var(--line); background: var(--surface); } .lanes button { display: grid; gap: 2px; padding: 12px 14px; border: 0; background: none; text-align: left; font-size: 13px; color: var(--muted); cursor: pointer; } .lanes button + button { border-left: 1px solid var(--line); } .lanes b { font-size: 22px; line-height: 1.2; color: var(--head); } .lanes [aria-pressed='true'] { background: var(--primary); color: #fff; } .lanes [aria-pressed='true'] b { color: #fff; } .lanes button:focus-visible { outline-offset: -3px; }
@media (max-width: 699px) { .cards td.blk { text-align: left; } .cards td.num { text-align: right; } .cards td.pl { grid-column: 1 / -1; text-align: left; } .lanes { grid-template-columns: repeat(3, 1fr); } .lanes button:nth-child(4) { border-left: 0; } .lanes button:nth-child(n+4) { border-top: 1px solid var(--line); } }
</style>
