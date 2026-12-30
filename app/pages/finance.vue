<script setup lang="ts">
import { actable, actTotals, contractProgress, createAct, signAct } from '~/utils/domain'
const { state, run, can, now } = useErp()
const open = ref('c1')
const c = computed(() => state.value.contracts.find(x => x.id === open.value)!)
const p = computed(() => contractProgress(state.value, open.value))
const ready = computed(() => actable(state.value, open.value))
const t = computed(() => actTotals(state.value, open.value, ready.value.map(i => i.id)))
const acts = computed(() => state.value.acts.filter(a => a.contractId === open.value))
</script>
<template>
  <section class="stack"><header><h1>Договоры и акты</h1><p class="muted">Акт собирается из отгруженного, сумма считается сама</p></header>
    <div class="block"><label class="field">Договор<select v-model="open"><option v-for="x in state.contracts" :key="x.id" :value="x.id">{{ x.no }}, {{ x.name }}, {{ x.customer }}</option></select></label></div>
    <div class="two"><section class="block stack"><h2>Новый акт</h2><p v-if="!can('act')" class="empty">Акты собирает директор.</p><template v-else-if="ready.length"><p>{{ plural(ready.length, 'изделие', 'изделия', 'изделий') }} без акта: <template v-for="(i, n) in ready" :key="i.id"><NuxtLink class="link" :to="`/item?i=${i.id}`">{{ i.id }}</NuxtLink>{{ n < ready.length - 1 ? ', ' : '' }}</template></p>
        <dl class="sum"><div><dt>Выполнено, {{ tons(t.tons) }} по {{ money(c.rate) }}</dt><dd>{{ money(t.sum) }}</dd></div><div><dt>Зачёт аванса, {{ c.advancePct }}%</dt><dd>−{{ money(t.advance) }}</dd></div><div><dt>Удержание до сдачи, {{ c.retentionPct }}%</dt><dd>−{{ money(t.retention) }}</dd></div><div class="total"><dt>К оплате</dt><dd>{{ money(t.toPay) }}</dd></div></dl><button class="btn" type="button" @click="run('act', s => createAct(s, open, now()), 'Акт создан и отправлен на подпись')">Создать акт</button></template><p v-else class="empty">Всё отгруженное уже в актах. Следующий акт появится после рейса.</p></section>
      <section class="block stack"><h2>По договору</h2><dl class="sum"><div><dt>Всего</dt><dd>{{ tons(p.total) }}</dd></div><div><dt>Отгружено</dt><dd>{{ tons(p.shipped) }}</dd></div><div><dt>Подписано к оплате</dt><dd>{{ money(p.toPay) }}</dd></div><div><dt>На подписи</dt><dd>{{ money(p.waiting) }}</dd></div><div><dt>Срок</dt><dd>{{ day(c.due) }}</dd></div></dl></section></div>
    <section class="block"><h2>Акты</h2><table v-if="acts.length" class="table cards tb"><thead><tr><th>Акт</th><th class="num">К оплате</th><th>Состав</th><th class="num">Состояние</th></tr></thead><tbody><tr v-for="a in acts" :key="a.id"><td><b>{{ a.id }}</b> <span class="muted">от {{ day(a.at) }}</span></td><td class="num"><b>{{ money(a.toPay) }}</b></td><td class="muted">{{ plural(a.itemIds.length, 'изделие', 'изделия', 'изделий') }}</td><td class="num"><button v-if="a.status === 'review' && can('act')" class="link" type="button" @click="run('act', s => signAct(s, a.id), `Акт ${a.id} подписан`)">Отметить подписанным</button><span v-else class="tag" :class="a.status === 'signed' ? 'ok' : 'wait'">{{ a.status === 'signed' ? 'Подписан' : 'На подписи' }}</span></td></tr></tbody></table><p v-else class="empty">Актов ещё нет.</p></section>
  </section>
</template>
<style scoped>.tb { margin-top: 12px; }</style>
