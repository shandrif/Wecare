<script setup lang="ts">
import { pick, t, ts, intlLocale } from '../i18n'
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { STATUS_LABEL, api } from '../api'
import NumberTicker from '../components/inspira/NumberTicker.vue'

interface Cell { grp: string; col: string; col_ar: string | null; n: number; worst: number }
interface ManagerRow { rom: string; am: string; stores: number; total: number; open: number; serious_open: number; breaches: number; avg_days: number | null }
type Dim = 'rom' | 'am' | 'department'
const DIMS: [Dim, string][] = [['rom', 'Regional manager'], ['am', 'Area manager'], ['department', 'Department']]
const dim = ref<Dim>('rom')
const data = ref<any>(null)
onMounted(async () => { data.value = await api('GET', '/dashboard') })

const today = computed(() => new Date().toLocaleDateString(intlLocale.value, { day: 'numeric', month: 'long', year: 'numeric' }))

const kpis = computed(() => {
  const k = data.value?.kpis
  if (!k) return []
  return [
    { label: 'Open cases', value: k.open, to: '/cases?view=open' },
    { label: 'Critical open', value: k.critical_open, to: '/cases?view=open&risk=critical', alert: k.critical_open > 0 },
    { label: 'High risk open', value: k.high_open, to: '/cases?view=open&risk=high' },
    { label: 'Closed cases', value: k.closed, to: '/cases?view=closed' },
    { label: 'Average resolution', value: k.avg_resolution_days, suffix: 'days', decimals: 1 },
    { label: 'Reopened cases', value: k.reopened, to: '/cases?view=all&status=reopened' },
  ]
})

const cells = computed<Cell[]>(() => data.value?.heatmap.cells[dim.value] ?? [])
const columns = computed<string[]>(() => {
  const totals = new Map<string, number>()
  for (const c of cells.value) totals.set(c.col, (totals.get(c.col) ?? 0) + c.n)
  return [...totals].sort((a, b) => b[1] - a[1]).map(([d]) => d)
})
const colName = (d: string) => pick(d, cells.value.find((c) => c.col === d)?.col_ar)
const maxCell = computed(() => Math.max(1, ...cells.value.map((c) => c.n)))
function cell(grp: string, col: string): Cell | undefined {
  return cells.value.find((c) => c.grp === grp && c.col === col)
}

// Area managers grouped under their regional manager, with team totals
const teams = computed(() => {
  const rows: ManagerRow[] = data.value?.managers ?? []
  const byRom = new Map<string, ManagerRow[]>()
  for (const r of rows) byRom.set(r.rom, [...(byRom.get(r.rom) ?? []), r])
  return [...byRom].map(([rom, ams]) => {
    const sum = (k: 'stores' | 'total' | 'open' | 'serious_open' | 'breaches') => ams.reduce((s, r) => s + r[k], 0)
    return { rom, ams, stores: sum('stores'), total: sum('total'), open: sum('open'), serious_open: sum('serious_open'), breaches: sum('breaches') }
  }).sort((a, b) => b.serious_open - a.serious_open || b.total - a.total)
})
const perStore = (total: number, stores: number) => (stores ? (total / stores).toFixed(1) : '0.0')
function shade(n: number) {
  // ink density in the accent: 0.12 for one case up to 0.9 at the busiest cell
  return `rgb(38 124 104 / ${(0.12 + 0.78 * (n / maxCell.value)).toFixed(2)})`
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

    <!-- Admin only: a person named as involved in two or more complaints -->
    <section v-if="data.repeat_people?.length" class="card mt-4 p-5 md:p-6 border-2 border-[#c2564a]/60">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="text-[15px] font-medium text-risk-high">{{ t('People named in more than one complaint') }}</h2>
        <span class="meta">{{ t('Only you can see this') }}</span>
      </div>
      <p class="mt-1 text-[13px] text-ink-3">{{ t('Matched by name, so check each case before acting') }}</p>
      <ul class="mt-4 flex flex-col">
        <li v-for="p in data.repeat_people" :key="p.name_key" class="py-3 border-b border-line last:border-0 flex flex-wrap items-start gap-x-4 gap-y-1">
          <div class="min-w-[12rem] flex-1">
            <div class="text-[14px] font-medium" dir="auto">{{ p.name }}</div>
            <div class="text-[12px] text-ink-3"><bdi v-if="p.roles">{{ p.roles.split(',').join(', ') }}</bdi><template v-if="p.roles && p.stores"> · </template><bdi v-if="p.stores">{{ p.stores.split(',').join(', ') }}</bdi></div>
          </div>
          <div class="text-[13px] text-ink-2">
            <span class="font-mono tabular-nums text-risk-high font-medium">{{ p.n }}</span> {{ t('complaints') }} · {{ t('{n} open', { n: p.open }) }}<template v-if="p.serious"> · <span class="text-risk-high">{{ t('{n} high or critical', { n: p.serious }) }}</span></template>
          </div>
          <div class="basis-full flex flex-wrap gap-x-2 text-[12px]">
            <RouterLink v-for="cid in p.ids.split(',')" :key="cid" :to="`/cases/${cid}`" class="font-mono text-accent-ink hover:underline">{{ cid }}</RouterLink>
          </div>
        </li>
      </ul>
    </section>

    <div class="mt-4 grid xl:grid-cols-[minmax(0,1fr)_340px] gap-4">
      <section class="card p-5 md:p-6 min-w-0">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h2 class="text-[15px] font-medium">{{ t('Where complaints concentrate') }}</h2>
          <div class="inline-flex p-0.5 rounded-[8px] bg-raised text-[12px]" role="radiogroup" :aria-label="t('Group by')">
            <button v-for="[d, label] in DIMS" :key="d" type="button" role="radio" :aria-checked="dim === d"
              class="h-7 px-2.5 rounded-[6px] transition-colors" :class="dim === d ? 'bg-card shadow-[0_1px_2px_rgba(0,0,0,0.08)] text-ink' : 'text-ink-2 hover:text-ink'"
              @click="dim = d">{{ t(label) }}</button>
          </div>
        </div>
        <p class="meta mt-1">{{ t('Last 180 days · cases by topic') }}</p>
        <div v-if="!columns.length" class="py-16 text-center text-ink-3">{{ t('No complaints in the last 180 days') }}</div>
        <div v-else class="mt-5 overflow-x-auto">
          <table class="w-full border-separate border-spacing-[3px] text-[13px]">
            <thead>
              <tr>
                <th class="w-[120px]" />
                <th v-for="d in columns" :key="d" class="px-1 pb-2 font-normal text-[12px] text-ink-3 text-start align-bottom min-w-[84px]">{{ colName(d) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in data.heatmap.groups" :key="g">
                <th class="pe-3 font-normal text-ink-2 text-start whitespace-nowrap">{{ t(g) }}</th>
                <td v-for="d in columns" :key="d" class="p-0">
                  <div v-if="cell(g, d)" class="h-11 rounded-[6px] px-2.5 flex items-center justify-between"
                    :style="{ background: shade(cell(g, d)!.n) }"
                    :title="t('{group}, {department}: {n} cases, worst risk {level}', { group: t(g), department: colName(d), n: cell(g, d)!.n, level: t(WORST[cell(g, d)!.worst]) })">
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
            <span class="flex items-center gap-2">{{ t('Fewer') }}<span class="flex gap-[2px]"><span v-for="i in 5" :key="i" class="w-4 h-2.5 rounded-[2px]" :style="{ background: `rgb(38 124 104 / ${0.12 + 0.19 * (i - 1)})` }" /></span>{{ t('More') }}</span>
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

    <section class="card mt-4 p-5 md:p-6">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="text-[15px] font-medium">{{ t('Compliance by area manager') }}</h2>
        <span class="meta">{{ t('Last 180 days · active stores') }}</span>
      </div>
      <div class="mt-4 overflow-x-auto">
        <table class="w-full text-[13px] min-w-[760px]">
          <thead>
            <tr class="text-start text-[12px] text-ink-3 border-b border-line">
              <th class="font-normal text-start h-9 pe-3">{{ t('Regional and area manager') }}</th>
              <th class="font-normal text-end px-3">{{ t('Stores') }}</th>
              <th class="font-normal text-end px-3">{{ t('Complaints') }}</th>
              <th class="font-normal text-end px-3">{{ t('Per store') }}</th>
              <th class="font-normal text-end px-3">{{ t('Open') }}</th>
              <th class="font-normal text-end px-3">{{ t('High or critical open') }}</th>
              <th class="font-normal text-end ps-3">{{ t('Past SLA') }}</th>
            </tr>
          </thead>
          <tbody v-for="team in teams" :key="team.rom">
            <tr class="border-t border-line bg-raised/60">
              <th class="text-start font-medium h-10 pe-3 ps-2"><RouterLink :to="{ path: '/cases', query: { rom: team.rom } }" class="hover:text-accent-ink">{{ team.rom }}</RouterLink></th>
              <td class="text-end px-3 font-mono tabular-nums">{{ team.stores }}</td>
              <td class="text-end px-3 font-mono tabular-nums font-medium">{{ team.total }}</td>
              <td class="text-end px-3 font-mono tabular-nums">{{ perStore(team.total, team.stores) }}</td>
              <td class="text-end px-3 font-mono tabular-nums">{{ team.open }}</td>
              <td class="text-end px-3 font-mono tabular-nums" :class="team.serious_open ? 'text-risk-high font-medium' : 'text-ink-3'">{{ team.serious_open }}</td>
              <td class="text-end ps-3 pe-2 font-mono tabular-nums" :class="team.breaches ? 'text-ink' : 'text-ink-3'">{{ team.breaches }}</td>
            </tr>
            <tr v-for="r in team.ams" :key="r.am" class="border-t border-line">
              <td class="h-9 pe-3 ps-6"><RouterLink :to="{ path: '/cases', query: { am: r.am } }" class="text-ink-2 hover:text-accent-ink">{{ r.am === team.rom ? t('{name} (direct)', { name: r.am }) : r.am }}</RouterLink></td>
              <td class="text-end px-3 font-mono tabular-nums text-ink-2">{{ r.stores }}</td>
              <td class="text-end px-3 font-mono tabular-nums">{{ r.total }}</td>
              <td class="text-end px-3 font-mono tabular-nums text-ink-2">{{ perStore(r.total, r.stores) }}</td>
              <td class="text-end px-3 font-mono tabular-nums text-ink-2">{{ r.open }}</td>
              <td class="text-end px-3 font-mono tabular-nums" :class="r.serious_open ? 'text-risk-high' : 'text-ink-3'">{{ r.serious_open }}</td>
              <td class="text-end ps-3 pe-2 font-mono tabular-nums" :class="r.breaches ? 'text-ink-2' : 'text-ink-3'">{{ r.breaches }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
      <section class="card p-5 md:p-6">
        <h2 class="text-[15px] font-medium">{{ t('Stores with the most complaints') }}</h2>
        <p class="mt-1 text-[13px] text-ink-3">{{ t('Last 180 days') }}</p>
        <p v-if="!data.top_stores.length" class="mt-6 text-[13px] text-ink-3">{{ t('None right now') }}</p>
        <ul v-else class="mt-4 flex flex-col gap-3">
          <li v-for="s in data.top_stores" :key="s.id">
            <RouterLink :to="{ path: '/cases', query: { store: s.id } }" class="block group">
              <div class="flex justify-between gap-3 text-[13px]">
                <span class="truncate group-hover:text-accent-ink">{{ pick(s.name, s.name_ar) }} <bdi class="meta">{{ s.code }}</bdi></span>
                <span class="font-mono tabular-nums shrink-0">{{ s.total }}<span v-if="s.serious_open" class="text-risk-high"> · {{ s.serious_open }}</span></span>
              </div>
              <div class="text-[12px] text-ink-3">{{ t(s.city) }} · {{ s.area_manager }}</div>
              <div class="mt-1.5 h-1 rounded-full bg-raised"><div class="h-full rounded-full bg-ink-2" :style="{ width: `${(s.total / data.top_stores[0].total) * 100}%` }" /></div>
            </RouterLink>
          </li>
        </ul>
        <p v-if="data.top_stores.some((s: any) => s.serious_open)" class="mt-4 text-[12px] text-ink-3"><span class="text-risk-high">·</span> {{ t('high or critical and still open') }}</p>
      </section>
      <section class="card p-5 md:p-6">
        <h2 class="text-[15px] font-medium">{{ t('Repeated issues') }}</h2>
        <p class="mt-1 text-[13px] text-ink-3">{{ t('Same topic at the same store three or more times in 90 days') }}</p>
        <p v-if="!data.repeated.length" class="mt-6 text-[13px] text-ink-3">{{ t('None right now') }}</p>
        <ul v-else class="mt-4 flex flex-col gap-3">
          <li v-for="r in data.repeated" :key="r.grp + r.store_code">
            <div class="flex justify-between text-[13px]"><span>{{ t(r.grp) }} · {{ pick(r.store_name, r.store_name_ar) }} <bdi class="meta">{{ r.store_code }}</bdi></span><span class="font-mono tabular-nums">{{ r.n }}</span></div>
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
