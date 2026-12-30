<script setup lang="ts">
import { inNorm, measure, NORM } from '~/utils/domain'
const { state, run, can, user, now } = useErp()
const picked = ref(''), microns = ref<number | ''>('')
const queue = computed(() => state.value.items.filter(i => i.stage === 'qc'))
const current = computed(() => queue.value.find(i => i.id === picked.value) ?? queue.value[0])
const checks = computed(() => state.value.entries.filter(e => e.op === 'qc' && !e.canceled))
const verdict = computed(() => microns.value === '' ? null : inNorm(Number(microns.value)))
function save() { const i = current.value!, v = Number(microns.value); if (run('measure', s => measure(s, i.id, v, user.value, now()), inNorm(v) ? `${i.id} принято` : `${i.id} вернули на покраску, цех уже видит`)) { microns.value = ''; picked.value = '' } }
</script>
<template>
  <section class="stack"><header><h1>Контроль покрытия</h1><p class="muted">Норма {{ NORM.min }}–{{ NORM.max }} мкм. Брак сразу возвращается на участок покраски.</p></header>
    <div class="two"><form class="block stack" @submit.prevent="save"><h2>Внести промер</h2>
      <p v-if="!can('measure')" class="empty">Промеры вносит контролёр.</p>
      <template v-else-if="current"><label class="field">Изделие<select :value="current.id" @change="picked = ($event.target as HTMLSelectElement).value"><option v-for="i in queue" :key="i.id" :value="i.id">{{ i.name }} {{ i.id }}, {{ i.block }}</option></select></label><label class="field">Толщина, мкм<input v-model="microns" type="number" inputmode="numeric" min="1" max="999" required placeholder="Показание толщиномера"></label>
        <p v-if="verdict !== null" :class="verdict ? 'ok' : 'err'">{{ verdict ? 'В норме, изделие можно будет отгрузить.' : 'Вне нормы, изделие вернётся на покраску.' }}</p><button class="btn wide" type="submit">Сохранить промер</button></template>
      <p v-else class="empty">Очередь пуста. Изделия появятся после покраски.</p></form>
      <section class="block"><h2>Последние промеры</h2><table class="table"><tbody><tr v-for="e in checks.slice(0, 9)" :key="e.id"><td><NuxtLink class="link" :to="`/item?i=${e.itemId}`">{{ e.itemId }}</NuxtLink></td><td class="muted small">{{ day(e.at) }}</td><td class="num"><b :class="{ err: e.result === 'defect' }">{{ e.microns }}</b></td></tr></tbody></table></section></div>
  </section>
</template>
<style scoped>.table b.err { color: var(--err); }</style>
