<script setup lang="ts">
import { STAGES, type Item } from '~/utils/domain'
const { item } = defineProps<{ item: Item }>()
const { state } = useErp()
const defect = computed(() => state.value.entries.find(e => e.itemId === item.id && !e.canceled)?.result === 'defect')
</script>
<template><span class="tag" :class="defect ? 'err' : item.stage === 'ready' ? 'ok' : ''">{{ defect ? 'Перекрасить' : STAGES[item.stage] }}</span></template>
