<script setup lang="ts">
import { ship } from '~/utils/domain'
const { state, run, can, now } = useErp()
const contract = ref(''), picked = ref<string[]>([]), vehicle = ref(''), driver = ref('')
const options = computed(() => state.value.contracts.map(c => ({ ...c, ready: state.value.items.filter(i => i.contractId === c.id && i.stage === 'ready') })).filter(c => c.ready.length))
const current = computed(() => options.value.find(c => c.id === contract.value) ?? options.value[0])
const chosen = computed(() => current.value?.ready.filter(i => picked.value.includes(i.id)) ?? [])
const weight = computed(() => chosen.value.reduce((s, i) => s + i.weight, 0) / 1000)
watch(() => current.value?.id, () => { picked.value = [] })
function send() { if (run('ship', s => ship(s, chosen.value.map(i => i.id), vehicle.value, driver.value, now()), 'Рейс оформлен')) { picked.value = []; vehicle.value = ''; driver.value = '' } }
</script>
<template>
  <section class="stack"><header><h1>Отгрузки</h1><p class="muted">В рейс попадают только изделия, которые принял контроль</p></header>
    <div class="two"><form class="block stack" @submit.prevent="send"><h2>Новый рейс</h2>
      <p v-if="!can('ship')" class="empty">Рейсы оформляет мастер или снабженец.</p>
      <template v-else-if="current"><label class="field">Договор<select :value="current.id" @change="contract = ($event.target as HTMLSelectElement).value"><option v-for="c in options" :key="c.id" :value="c.id">{{ c.no }}, {{ c.name }}</option></select></label>
        <fieldset><legend class="small muted">Изделия</legend><label v-for="i in current.ready" :key="i.id" class="pick"><input v-model="picked" type="checkbox" :value="i.id"><span><b>{{ i.name }} {{ i.id }}</b><small>{{ i.block }}</small></span><span>{{ i.weight.toLocaleString('ru-RU') }} кг</span></label></fieldset>
        <div class="filters"><label class="field">Машина<input v-model="vehicle" required placeholder="А 000 АА 78"></label><label class="field">Водитель<input v-model="driver" required placeholder="Фамилия И."></label></div>
        <button class="btn wide" type="submit" :disabled="!chosen.length">{{ chosen.length ? `Отгрузить ${plural(chosen.length, 'изделие', 'изделия', 'изделий')}, ${tons(weight)}` : 'Выберите изделия' }}</button></template>
      <p v-else class="empty">Готовых изделий нет: всё уехало или ждёт контроля.</p></form>
      <section class="block"><h2>Рейсы</h2><ul class="trips"><li v-for="s in state.shipments" :key="s.id"><div class="head"><b>{{ s.id }}</b><span class="small muted">{{ time(s.at) }}</span></div><p class="small">{{ s.vehicle }}, {{ s.driver }}</p><p class="small links"><NuxtLink v-for="i in s.itemIds" :key="i" class="link" :to="`/item?i=${i}`">{{ i }}</NuxtLink></p></li></ul></section></div>
  </section>
</template>
<style scoped>fieldset { border: 0; padding: 0; margin: 0; min-width: 0; } .pick { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--line); cursor: pointer; } .pick input { width: 20px; height: 20px; accent-color: var(--primary); } b { color: var(--head); } small { display: block; color: var(--muted); font-size: 13px; } .trips li { padding: 12px 0; display: grid; gap: 4px; } .trips li + li { border-top: 1px solid var(--line); } .links { display: flex; flex-wrap: wrap; gap: 4px 12px; }</style>
