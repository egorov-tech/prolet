<script setup lang="ts">
import QR from 'qrcode'
const { value } = defineProps<{ value: string }>()
const svg = ref('')
watchEffect(async () => { svg.value = await QR.toString(value, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#123536', light: '#0000' } }) })
</script>
<!-- Разметку создаёт библиотека из адреса самой страницы, пользовательский ввод сюда не попадает. -->
<template><div class="qr" role="img" aria-label="QR-код изделия" v-html="svg" /></template>
<style scoped>.qr { width: 128px; height: 128px; flex: none; } .qr :deep(svg) { display: block; width: 100%; height: 100%; }</style>
