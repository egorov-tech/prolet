<script setup lang="ts">
import { STAGES, type WorkStage } from '~/utils/domain'
const { state } = useErp()
const op = ref<WorkStage | ''>(''), worker = ref(''), q = ref(''), canceled = ref(false), limit = ref(20)
const workers = computed(() => [...new Set(state.value.entries.map(e => e.worker))].sort())
const rows = computed(() => state.value.entries.filter(e => (!op.value || e.op === op.value) && (!worker.value || e.worker === worker.value) && (!q.value || e.itemId.toLowerCase().includes(q.value.trim().toLowerCase())) && (canceled.value || !e.canceled)))
const area = computed(() => rows.value.filter(e => !e.canceled).reduce((s, e) => s + state.value.items.find(i => i.id === e.itemId)!.area, 0))
watch([op, worker, q, canceled], () => { limit.value = 20 })
</script>
<template>
  <section class="stack"><header><h1>Журнал работ</h1><p class="muted">{{ plural(rows.length, 'запись', 'записи', 'записей') }}, {{ area.toLocaleString('ru-RU') }} м²</p></header>
    <div class="block stack"><div class="filters"><label class="field">Операция<select v-model="op"><option value="">Все операции</option><option v-for="o in (['assembly', 'weld', 'paint', 'qc'] as const)" :key="o" :value="o">{{ STAGES[o] }}</option></select></label><label class="field">Сотрудник<select v-model="worker"><option value="">Все сотрудники</option><option v-for="w in workers" :key="w">{{ w }}</option></select></label><label class="field">Изделие<input v-model="q" type="search" placeholder="Например, K12"></label></div><label class="check"><input v-model="canceled" type="checkbox">Показать отменённые</label></div>
    <div class="block"><table v-if="rows.length" class="table cards"><thead><tr><th>Изделие</th><th>Операция</th><th>Сотрудник</th><th class="num">Когда</th></tr></thead><tbody><tr v-for="e in rows.slice(0, limit)" :key="e.id" :class="{ off: e.canceled }"><td><NuxtLink class="link" :to="`/item?i=${e.itemId}`">{{ e.itemId }}</NuxtLink></td><td>{{ STAGES[e.op] }}<span v-if="e.microns" :class="{ err: e.result === 'defect' }">, {{ e.microns }} мкм</span></td><td class="muted">{{ e.worker }}</td><td class="num muted nowrap">{{ time(e.at) }}</td></tr></tbody></table><p v-else class="empty">По этим условиям записей нет.</p><button v-if="rows.length > limit" class="btn soft wide more" type="button" @click="limit += 20">Показать ещё</button></div>
  </section>
</template>
<style scoped>.check { display: flex; align-items: center; gap: 8px; font-size: 14px; } .check input { width: 18px; height: 18px; accent-color: var(--primary); } .off td { text-decoration: line-through; opacity: .6; } .more { margin-top: 12px; }</style>
