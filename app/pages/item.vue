<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
import { cancelAction } from '~/utils/access'
import { canCancel, cancelEntry, finishOperation, measure, NORM, STAGES } from '~/utils/domain'
const route = useRoute()
const { state, run, can, user, now } = useErp()
const item = computed(() => state.value.items.find(i => i.id === route.query.i))
const contract = computed(() => state.value.contracts.find(c => c.id === item.value?.contractId))
const history = computed(() => state.value.entries.filter(e => e.itemId === item.value?.id))
const shipment = computed(() => state.value.shipments.find(s => s.id === item.value?.shipmentId))
const link = computed(() => import.meta.client ? location.href.split('#')[0]! : '')
const microns = ref<number | ''>('')
const defect = computed(() => { const e = history.value.find(x => !x.canceled); return e?.result === 'defect' ? e : undefined })
const inShop = computed(() => ['assembly', 'weld', 'paint'].includes(item.value?.stage ?? ''))
function finish() { const i = item.value!; run('finish', s => finishOperation(s, i.id, user.value, now()), `${i.id}: ${STAGES[i.stage].toLowerCase()} закрыта`) }
function check() { const i = item.value!, v = Number(microns.value); const ok = v >= NORM.min && v <= NORM.max; if (run('measure', s => measure(s, i.id, v, user.value, now()), ok ? `${i.id} принято, можно отгружать` : `${i.id} вернули на покраску`)) microns.value = '' }
</script>
<template>
  <section v-if="item && contract" class="stack">
    <header class="title"><NuxtLink to="/production" class="icon-btn" aria-label="Все изделия"><ArrowLeft :size="18" /></NuxtLink><div><h1>{{ item.name }} {{ item.id }}</h1><p class="muted">{{ contract.name }}, {{ item.block }}</p></div></header>
    <div class="two">
      <div class="stack">
        <section class="block now"><div><p class="small muted">Сейчас</p><p class="big">{{ defect ? 'Покраска заново' : STAGES[item.stage] }}</p>
          <p v-if="defect" class="err">Контроль намерил {{ defect.microns }} мкм, нужно {{ NORM.min }}–{{ NORM.max }}.</p></div>
          <template v-if="inShop"><button v-if="can('finish')" class="btn" type="button" @click="finish">Закрыть операцию «{{ STAGES[item.stage] }}»</button><p v-else class="muted">Операцию закрывает мастер цеха.</p></template>
          <form v-else-if="item.stage === 'qc' && can('measure')" class="measure" @submit.prevent="check"><label class="field">Толщина покрытия, мкм<input v-model="microns" type="number" inputmode="numeric" min="1" max="999" required :placeholder="`${NORM.min}–${NORM.max}`"></label><button class="btn" type="submit">Сохранить промер</button></form>
          <p v-else-if="item.stage === 'qc'" class="muted">Изделие ждёт промера от контролёра.</p>
          <NuxtLink v-else-if="item.stage === 'ready' && can('ship')" class="btn" to="/shipments">Оформить рейс</NuxtLink>
          <p v-else-if="shipment">Уехало рейсом {{ shipment.id }}, {{ time(shipment.at) }}. Машина {{ shipment.vehicle }}, водитель {{ shipment.driver }}.<template v-if="item.actId"> Вошло в акт {{ item.actId }}.</template></p>
        </section>
        <section class="block"><h2>История изделия</h2>
          <ol v-if="history.length" class="log"><li v-for="e in history" :key="e.id" :class="{ off: e.canceled }"><time class="muted small">{{ time(e.at) }}</time><span><b>{{ STAGES[e.op] }}</b><template v-if="e.microns">, <span :class="{ err: e.result === 'defect' }">{{ e.microns }} мкм{{ e.result === 'defect' ? ', брак' : '' }}</span></template><small>{{ e.worker }}<template v-if="e.canceled">, запись отменена</template></small></span><button v-if="canCancel(state, e.id) && can(cancelAction(e))" class="link small" type="button" @click="run(cancelAction(e), s => cancelEntry(s, e.id), 'Запись отменена, изделие вернулось на операцию')">Отменить</button></li></ol>
          <p v-else class="empty">Работа ещё не начиналась.</p>
        </section>
      </div>
      <section class="block tagcard"><div class="hole" aria-hidden="true" /><p class="mark">{{ item.id }}</p><p>{{ item.name }}, {{ item.block }}</p><div class="qrrow"><QrCode :value="link" /><p class="small">Наведите камеру телефона: откроется эта карточка</p></div><dl class="sum"><div><dt>Масса</dt><dd>{{ item.weight.toLocaleString('ru-RU') }} кг</dd></div><div><dt>Площадь покраски</dt><dd>{{ item.area }} м²</dd></div><div><dt>План</dt><dd>{{ day(item.plan) }}</dd></div><div><dt>Заказчик</dt><dd>{{ contract.customer }}</dd></div></dl></section>
    </div>
  </section>
  <section v-else class="block"><h1>Такой бирки нет</h1><p class="empty">Проверьте номер или найдите изделие в списке.</p><NuxtLink to="/production" class="btn">Открыть производство</NuxtLink></section>
</template>
<style scoped>
.title { display: flex; gap: 12px; align-items: center; } .now { display: grid; gap: 16px; } .big { font-size: 26px; font-weight: 650; color: var(--head); line-height: 1.25; } .measure { display: grid; grid-template-columns: minmax(0, 240px) auto; gap: 12px; align-items: end; justify-content: start; } .now .btn { justify-self: start; }
.log { list-style: none; margin: 8px 0 0; padding: 0; } .log li { display: grid; grid-template-columns: 130px 1fr auto; gap: 12px; padding: 11px 0; align-items: baseline; } .log li + li { border-top: 1px solid var(--line); } .log b { color: var(--head); } .log small { display: block; color: var(--muted); font-size: 13px; } .off { text-decoration: line-through; opacity: .6; }
.tagcard { background: #f3c74a; border-color: #ddb030; color: #2b2712; display: grid; gap: 14px; padding: 20px; } .hole { width: 22px; height: 22px; border-radius: 50%; background: #e4ecea; border: 1px solid #c29a26; justify-self: center; } .mark { font-size: 40px; line-height: 1; font-weight: 700; letter-spacing: -.02em; } .qrrow { display: flex; gap: 16px; align-items: end; } .tagcard dt, .tagcard dd { color: inherit; } .tagcard .sum { border-top: 1px solid rgb(43 39 18 / .3); padding-top: 14px; }
@media (max-width: 599px) { .now .btn { width: 100%; } .measure { grid-template-columns: 1fr; } .log li { grid-template-columns: 1fr auto; } .log time { grid-column: 1 / -1; margin-bottom: -10px; } }
</style>
