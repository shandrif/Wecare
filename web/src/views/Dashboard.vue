<script setup lang="ts">
import { pick, t, ts, intlLocale } from '../i18n'
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { STATUS_LABEL, api } from '../api'
import NumberTicker from '../components/inspira/NumberTicker.vue'

interface Cell { grp: string; department: string; department_ar: string | null; n: number; worst: number }
const data = ref<any>(null)
onMounted(async () => { data.value = await api('GET', '/dashboard') })

const today = computed(() => new Date().toLocaleDateString(intlLocale.value, { day: 'numeric', month: 'long', year: 'numeric' }))

const kpis = computed(() => {
  const k = data.value?.kpis
  if (!k) return []
  return [
    { label: 'Open cases', value: k.open, to: '/cases?view=open' },
    { label: 'Critical open', value: k.critical_open, to: '/cases?risk=critical', alert: k.critical_open > 0 },
    { label: 'High risk open', value: k.high_open, to: '/cases?risk=high' },
    { label: 'Closed cases', value: k.closed },
    { label: 'Average resolution', value: k.avg_resolution_days, suffix: 'days', decimals: 1 },
    { label: 'Reopened cases', value: k.reopened, to: '/cases?status=reopened' },
  ]
})

const departments = computed<string[]>(() => {
  const cells: Cell[] = data.value?.heatmap.cells ?? []
  const totals = new Map<string, number>()
  for (const c of cells) totals.set(c.department, (totals.get(c.department) ?? 0) + c.n)
  return [...totals].sort((a, b) => b[1] - a[1]).map(([d]) => d)
})
const deptName = (d: string) => pick(d, ((data.value?.heatmap.cells ?? []) as Cell[]).find((c) => c.department === d)?.department_ar)
const maxCell = computed(() => Math.max(1, ...((data.value?.heatmap.cells ?? []) as Cell[]).map((c) => c.n)))
function cell(grp: string, dept: string): Cell | undefined {
  return (data.value.heatmap.cells as Cell[]).find((c) => c.grp === grp && c.department === dept)
}
function shade(n: number) {
  // ink density in the accent: 0.12 for one case up to 0.9 at the busiest cell
  return `rgb(31 107 85 / ${(0.12 + 0.78 * (n / maxCell.value)).toFixed(2)})`
}
const WORST = ['', 'Low', 'Medium', 'High', 'Critical']
const scoreTone = computed(() => {
  const s = data.value?.compliance.score ?? 100
  return s >= 80 ? 'Healthy' : s >= 60 ? 'Needs attention' : 'At risk'
})
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-2">
    <div>
      <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Overview') }}</h1>
      <p class="mt-1 text-ink-2">{{ today }}</p>
    </div>
    <span v-if="data" class="meta">{{ t('SLA breaches: {n}', { n: data.kpis.sla_breaches }) }}</span>
  </div>

  <template v-if="data">
    <div class="mt-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      <component :is="k.to ? RouterLink : 'div'" v-for="k in kpis" :key="k.label" :to="k.to"
        class="card px-5 py-4 flex flex-col justify-between min-h-[100px]" :class="k.to ? 'hover:border-line-strong transition-colors' : ''">
        <div class="text-[13px] text-ink-2">{{ t(k.label) }}</div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="text-[30px] leading-none font-medium" :class="k.alert ? 'text-risk-critical' : ''">
            <template v-if="k.value === null">–</template>
            <NumberTicker v-else :value="k.value" :decimal-places="k.decimals ?? 0" :duration="700" />
          </span>
          <span v-if="k.suffix && k.value !== null" class="text-[13px] text-ink-3">{{ t(k.suffix) }}</span>
        </div>
      </component>
    </div>

    <div class="mt-4 grid xl:grid-cols-[minmax(0,1fr)_340px] gap-4">
      <section class="card p-5 md:p-6 min-w-0">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h2 class="text-[15px] font-medium">{{ t('Where complaints concentrate') }}</h2>
          <span class="meta">{{ t('Last 180 days · cases by topic and department') }}</span>
        </div>
        <div v-if="!departments.length" class="py-16 text-center text-ink-3">{{ t('No complaints in the last 180 days') }}</div>
        <div v-else class="mt-5 overflow-x-auto">
          <table class="w-full border-separate border-spacing-[3px] text-[13px]">
            <thead>
              <tr>
                <th class="w-[120px]" />
                <th v-for="d in departments" :key="d" class="px-1 pb-2 font-normal text-[12px] text-ink-3 text-start align-bottom min-w-[84px]">{{ deptName(d) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in data.heatmap.groups" :key="g">
                <th class="pe-3 font-normal text-ink-2 text-start whitespace-nowrap">{{ t(g) }}</th>
                <td v-for="d in departments" :key="d" class="p-0">
                  <div v-if="cell(g, d)" class="h-11 rounded-[6px] px-2.5 flex items-center justify-between"
                    :style="{ background: shade(cell(g, d)!.n) }"
                    :title="t('{group}, {department}: {n} cases, worst risk {level}', { group: t(g), department: deptName(d), n: cell(g, d)!.n, level: t(WORST[cell(g, d)!.worst]) })">
                    <span class="font-mono tabular-nums" :class="cell(g, d)!.n / maxCell > 0.45 ? 'text-white' : 'text-ink'">{{ cell(g, d)!.n }}</span>
                    <span v-if="cell(g, d)!.worst >= 3" class="size-2 rounded-full ring-2 ring-white/70"
                      :class="cell(g, d)!.worst === 4 ? 'bg-risk-critical' : 'bg-risk-high'" />
                  </div>
                  <div v-else class="h-11 rounded-[6px] bg-raised" />
                </td>
              </tr>
            </tbody>
          </table>
          <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-3">
            <span class="flex items-center gap-2">{{ t('Fewer') }}<span class="flex gap-[2px]"><span v-for="i in 5" :key="i" class="w-4 h-2.5 rounded-[2px]" :style="{ background: `rgb(31 107 85 / ${0.12 + 0.19 * (i - 1)})` }" /></span>{{ t('More') }}</span>
            <span class="flex items-center gap-1.5"><span class="size-2 rounded-full bg-risk-high" />{{ t('High risk case present') }}</span>
            <span class="flex items-center gap-1.5"><span class="size-2 rounded-full bg-risk-critical" />{{ t('Critical case present') }}</span>
          </div>
        </div>
      </section>

      <section class="card p-5 md:p-6">
        <h2 class="text-[15px] font-medium">{{ t('Compliance score') }}</h2>
        <div class="mt-4 flex items-baseline gap-2">
          <span class="text-[44px] leading-none font-medium"><NumberTicker :value="data.compliance.score" :duration="900" /></span>
          <span class="text-ink-3" dir="ltr">/ 100</span>
          <span class="ms-auto text-[13px] text-ink-2">{{ t(scoreTone) }}</span>
        </div>
        <div class="mt-4 h-1.5 rounded-full bg-raised overflow-hidden">
          <div class="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" :style="{ width: `${data.compliance.score}%` }" />
        </div>
        <ul class="mt-5 flex flex-col">
          <li v-for="p in data.compliance.penalties" :key="p.label" class="py-2.5 border-t border-line first:border-t-0">
            <div class="flex items-baseline justify-between gap-3">
              <span class="text-[13px]">{{ t(p.label) }}</span>
              <span class="font-mono text-[13px] tabular-nums" dir="ltr" :class="p.value ? 'text-ink' : 'text-ink-3'">{{ p.value ? `−${p.value}` : '0' }}</span>
            </div>
            <div class="text-[12px] text-ink-3 mt-0.5">{{ ts(p.detail) }}</div>
          </li>
        </ul>
      </section>
    </div>

    <div class="mt-4 grid md:grid-cols-2 gap-4">
      <section class="card p-5 md:p-6">
        <h2 class="text-[15px] font-medium">{{ t('Repeated issues') }}</h2>
        <p class="mt-1 text-[13px] text-ink-3">{{ t('Same topic in the same department three or more times in 90 days') }}</p>
        <p v-if="!data.repeated.length" class="mt-6 text-[13px] text-ink-3">{{ t('None right now') }}</p>
        <ul v-else class="mt-4 flex flex-col gap-3">
          <li v-for="r in data.repeated" :key="r.grp + r.department">
            <div class="flex justify-between text-[13px]"><span>{{ t(r.grp) }} · {{ pick(r.department, r.department_ar) }}</span><span class="font-mono tabular-nums">{{ r.n }}</span></div>
            <div class="mt-1.5 h-1 rounded-full bg-raised"><div class="h-full rounded-full bg-ink-2" :style="{ width: `${(r.n / data.repeated[0].n) * 100}%` }" /></div>
          </li>
        </ul>
      </section>
      <section class="card p-5 md:p-6">
        <h2 class="text-[15px] font-medium">{{ t('Cases by status') }}</h2>
        <ul class="mt-4 flex flex-col">
          <li v-for="s in data.by_status" :key="s.status" class="h-9 flex items-center justify-between border-t border-line first:border-t-0">
            <RouterLink :to="`/cases?status=${s.status}`" class="text-[13px] hover:text-accent-ink">{{ t(STATUS_LABEL[s.status]) }}</RouterLink>
            <span class="font-mono text-[13px] tabular-nums">{{ s.n }}</span>
          </li>
        </ul>
      </section>
    </div>
  </template>
</template>
