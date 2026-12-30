<script setup lang="ts">
import { decideInvoice, receiveInvoice, shortage, type Invoice } from '~/utils/domain'
const { state, run, can } = useErp()
const open = ref(''), note = ref(''), refusing = ref(false)
const LABEL = { pending: 'Ждёт решения', approved: 'Согласован', rejected: 'Отклонён', received: 'На складе' } as const
const inv = computed(() => state.value.invoices.find(i => i.id === open.value) ?? state.value.invoices.find(i => i.status === 'pending') ?? state.value.invoices[0]!)
const mat = (i: Invoice) => state.value.materials.find(m => m.id === i.materialId)!
const m = computed(() => mat(inv.value))
const diff = computed(() => Math.round((inv.value.price / m.value.lastPrice - 1) * 1000) / 10)
watch(() => inv.value.id, () => { refusing.value = false; note.value = '' })
function decide(ok: boolean) { const i = inv.value; open.value = i.id; if (run('decide', s => decideInvoice(s, i.id, ok, note.value), ok ? `Счёт ${i.no} согласован` : `Счёт ${i.no} вернулся снабжению`)) refusing.value = false }
</script>
<template>
  <section class="stack"><header><h1>Счета поставщиков</h1><p class="muted">Рядом со счётом потребность, остаток и прошлая цена</p></header>
    <div class="two flip"><section class="block"><ul class="list"><li v-for="i in state.invoices" :key="i.id"><button type="button" :aria-current="i.id === inv.id || undefined" @click="open = i.id"><span><b>{{ i.supplier }}</b><small>№ {{ i.no }}, {{ mat(i).name }}</small></span><span class="r"><b>{{ money(i.qty * i.price) }}</b><span class="tag" :class="{ wait: i.status === 'pending', ok: i.status === 'approved', err: i.status === 'rejected' }">{{ LABEL[i.status] }}</span></span></button></li></ul></section>
      <section class="block stack"><div class="head"><div><h2>Счёт № {{ inv.no }}</h2><p class="muted small">{{ inv.supplier }}, с {{ day(inv.since) }}</p></div><b class="total">{{ money(inv.qty * inv.price) }}</b></div>
        <dl class="sum"><div><dt>Материал</dt><dd>{{ m.name }}</dd></div><div><dt>Нужно по чертежам</dt><dd>{{ m.need.toLocaleString('ru-RU') }} {{ m.unit }}</dd></div><div><dt>Есть на складе</dt><dd>{{ m.stock.toLocaleString('ru-RU') }} {{ m.unit }}</dd></div><div><dt>Не хватает</dt><dd :class="{ err: shortage(m) }">{{ shortage(m).toLocaleString('ru-RU') }} {{ m.unit }}</dd></div><div><dt>В счёте</dt><dd>{{ inv.qty.toLocaleString('ru-RU') }} {{ m.unit }}</dd></div><div><dt>Цена</dt><dd>{{ money(inv.price) }}<small v-if="inv.status !== 'received' && diff" :class="diff > 0 ? 'err' : 'ok'">{{ diff > 0 ? 'дороже' : 'дешевле' }} на {{ Math.abs(diff).toLocaleString('ru-RU') }}%, было {{ money(m.lastPrice) }}</small></dd></div></dl>
        <p v-if="inv.note" class="err">Причина отказа: {{ inv.note }}</p>
        <template v-if="inv.status === 'pending'"><template v-if="can('decide')"><label v-if="refusing" class="field">Что исправить<textarea v-model="note" autofocus /></label><div class="acts"><template v-if="refusing"><button class="btn" type="button" @click="decide(false)">Вернуть снабжению</button><button class="btn soft" type="button" @click="refusing = false">Назад</button></template><template v-else><button class="btn" type="button" @click="decide(true)">Согласовать</button><button class="btn soft" type="button" @click="refusing = true">Отклонить</button></template></div></template><p v-else class="muted">Решение принимает директор.</p></template>
        <template v-if="inv.status === 'approved'"><button v-if="can('receive')" class="btn" type="button" @click="open = inv.id; run('receive', s => receiveInvoice(s, inv.id), 'Материал принят на склад')">Принять на склад</button></template>
      </section></div>
  </section>
</template>
<style scoped>.list { margin: -8px; } .list button { width: 100%; display: flex; justify-content: space-between; gap: 14px; padding: 12px 10px; border: 0; border-radius: 10px; background: none; text-align: left; cursor: pointer; } .list button:hover { background: var(--soft); } .list [aria-current] { background: var(--tint); } b { color: var(--head); } small { display: block; color: var(--muted); font-size: 13px; font-weight: 500; } small.err { color: var(--err); } small.ok { color: var(--ok); } .r { text-align: right; flex: none; display: grid; justify-items: end; gap: 4px; } .total { font-size: 22px; } .acts { display: flex; gap: 10px; } .acts .btn { flex: 1; } @media (min-width: 1100px) { .flip { grid-template-columns: 1fr 1fr; } }</style>
