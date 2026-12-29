<script setup lang="ts">
import { shortage } from '~/utils/domain'
const { state } = useErp()
const coming = (id: string) => state.value.invoices.filter(i => i.materialId === id && i.status === 'approved').reduce((s, i) => s + i.qty, 0)
const f = (n: number, u: string) => `${n.toLocaleString('ru-RU')} ${u}`
</script>
<template><section class="stack"><header><h1>Склад</h1><p class="muted">Остаток против потребности по чертежам</p></header><div class="block"><table class="table cards"><thead><tr><th>Материал</th><th class="num">Остаток</th><th class="num">Нужно</th><th class="num">Едет</th><th class="num">Не хватает</th></tr></thead><tbody><tr v-for="m in state.materials" :key="m.id"><td><b>{{ m.name }}</b></td><td class="num"><span class="cap">есть </span>{{ f(m.stock, m.unit) }}</td><td class="num"><span class="cap">нужно </span>{{ f(m.need, m.unit) }}</td><td class="num muted"><span class="cap">едет </span>{{ coming(m.id) ? f(coming(m.id), m.unit) : 'нет' }}</td><td class="num"><b v-if="shortage(m)" class="err"><span class="cap err">не хватает </span>{{ f(shortage(m), m.unit) }}</b><span v-else class="ok">хватает</span></td></tr></tbody></table></div></section></template>
<style scoped>.table b.err { color: var(--err); } .cap { display: none; } @media (max-width: 699px) { .cap { display: inline; color: var(--muted); } .cap.err { color: inherit; } td:nth-child(3), td:nth-child(5) { text-align: left; } }</style>
