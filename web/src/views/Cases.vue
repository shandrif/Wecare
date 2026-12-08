<script setup lang="ts">
import { pick, t, ts, intlLocale } from '../i18n'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Search } from 'lucide-vue-next'
import { STATUS_LABEL, WAITING_LABEL, ageDays, api, session } from '../api'
import RiskTick from '../components/RiskTick.vue'
import StatusPill from '../components/StatusPill.vue'

const route = useRoute()
const router = useRouter()
const filters = reactive({
  view: (route.query.view as string) ?? '', status: (route.query.status as string) ?? '',
  risk: (route.query.risk as string) ?? '', q: (route.query.q as string) ?? '',
  rom: (route.query.rom as string) ?? '', am: (route.query.am as string) ?? '', store: (route.query.store as string) ?? '',
})
const stores = ref<{ id: number; code: string; name: string; area_manager: string; regional_manager: string }[]>([])
const roms = computed(() => [...new Set(stores.value.map((s) => s.regional_manager))].sort())
const ams = computed(() => [...new Set(stores.value.filter((s) => !filters.rom || s.regional_manager === filters.rom).map((s) => s.area_manager))].sort())
const rows = ref<any[] | null>(null)
const isInvestigator = session.user?.role === 'investigator'
const myRole = session.user?.role

async function load() {
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][])
  router.replace({ query: Object.fromEntries(qs) })
  rows.value = (await api('GET', `/complaints?${qs}`)).complaints
}
let timer: ReturnType<typeof setTimeout>
watch(() => filters.q, () => { clearTimeout(timer); timer = setTimeout(load, 250) })
watch(() => [filters.view, filters.status, filters.risk, filters.rom, filters.am, filters.store], load)
// A new regional manager clears an area manager outside their team
watch(() => filters.rom, () => { if (filters.am && !ams.value.includes(filters.am)) filters.am = '' })
onMounted(async () => {
  await load()
  if (!isInvestigator) stores.value = (await api('GET', '/admin/stores')).stores
})
</script>

<template>
  <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t(isInvestigator ? 'My cases' : 'Cases') }}</h1>
  <p class="mt-1 text-ink-2">{{ t(isInvestigator ? 'Cases assigned to you' : 'Sorted by risk, then newest first') }}</p>

  <div class="mt-6 flex flex-wrap gap-2">
    <div class="relative w-full sm:w-[260px]">
      <Search :size="16" :stroke-width="1.5" class="absolute start-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input v-model="filters.q" class="input ps-9" :placeholder="t('Search')" :aria-label="t('Search by reference, title or store')" />
    </div>
    <select v-model="filters.view" class="input w-auto" :aria-label="t('Open or all')">
      <option value="">{{ t('All cases') }}</option>
      <option value="mine">{{ t('Waiting on me') }}</option>
      <option value="open">{{ t('Open only') }}</option>
    </select>
    <select v-model="filters.status" class="input w-auto" :aria-label="t('Status')">
      <option value="">{{ t('Any status') }}</option>
      <option v-for="(label, s) in STATUS_LABEL" :key="s" :value="s">{{ t(label) }}</option>
    </select>
    <select v-if="!isInvestigator" v-model="filters.rom" class="input w-auto max-w-[220px]" :aria-label="t('Regional ops manager')">
      <option value="">{{ t('Any regional manager') }}</option>
      <option v-for="r in roms" :key="r" :value="r">{{ r }}</option>
    </select>
    <select v-if="!isInvestigator" v-model="filters.am" class="input w-auto max-w-[220px]" :aria-label="t('Area manager')">
      <option value="">{{ t('Any area manager') }}</option>
      <option v-for="a in ams" :key="a" :value="a">{{ a }}</option>
    </select>
    <button v-if="filters.store" type="button" class="btn-secondary h-9" @click="filters.store = ''">
      {{ t('Store {code}', { code: stores.find((s) => String(s.id) === filters.store)?.code ?? '' }) }} ×
    </button>
    <select v-if="!isInvestigator" v-model="filters.risk" class="input w-auto" :aria-label="t('Risk')">
      <option value="">{{ t('Any risk') }}</option>
      <option value="critical">{{ t('Critical') }}</option>
      <option value="high">{{ t('High') }}</option>
      <option value="medium">{{ t('Medium') }}</option>
      <option value="low">{{ t('Low') }}</option>
    </select>
  </div>

  <div class="card mt-4 overflow-x-auto">
    <table class="w-full text-[14px] min-w-[960px]">
      <thead>
        <tr class="text-start text-[12px] text-ink-3 border-b border-line">
          <th class="font-normal px-5 h-10">{{ t('Reference') }}</th>
          <th class="font-normal px-3">{{ t('Complaint') }}</th>
          <th class="font-normal px-3">{{ t('Store') }}</th>
          <th class="font-normal px-3">{{ t('Status') }}</th>
          <th class="font-normal px-3">{{ t('Waiting on') }}</th>
          <th class="font-normal px-3">{{ t('Assignee') }}</th>
          <th class="font-normal px-5 text-end">{{ t('Age') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="rows && !rows.length"><td colspan="7" class="px-5 py-12 text-center text-ink-3">{{ t('No cases match these filters') }}</td></tr>
        <tr v-for="r in rows ?? []" :key="r.id" class="border-b border-line last:border-0 hover:bg-raised transition-colors cursor-pointer" @click="router.push(`/cases/${r.id}`)">
          <td class="px-5 h-[52px] whitespace-nowrap">
            <span class="inline-flex items-center gap-2.5">
              <RiskTick v-if="!isInvestigator" :level="r.risk_level" :score="r.risk_score" />
              <RouterLink :to="`/cases/${r.id}`" class="docket hover:text-accent-ink" dir="ltr" @click.stop>{{ r.id }}</RouterLink>
            </span>
          </td>
          <td class="px-3 max-w-[360px]">
            <div class="truncate font-medium" dir="auto">{{ r.title }}</div>
            <div class="text-[12px] text-ink-3 truncate">{{ pick(r.category_name, r.category_name_ar) }}<template v-if="r.escalated_to"> · {{ t('Escalated') }}</template></div>
          </td>
          <td class="px-3 text-ink-2 whitespace-nowrap">
            <template v-if="r.store_code">
              <div>{{ pick(r.store_name, r.store_name_ar) }} <bdi class="meta">{{ r.store_code }}</bdi></div>
              <div class="text-[12px] text-ink-3">{{ r.area_manager }}</div>
            </template>
            <template v-else>{{ pick(r.department_name, r.department_name_ar) || '–' }}</template>
          </td>
          <td class="px-3"><StatusPill :status="r.status" /></td>
          <td class="px-3 whitespace-nowrap" :class="r.waiting_on === myRole ? 'text-accent-ink font-medium' : 'text-ink-2'">{{ r.waiting_on ? t(WAITING_LABEL[r.waiting_on]) : '–' }}</td>
          <td class="px-3 text-ink-2 whitespace-nowrap">{{ r.assignee_name ?? t('Unassigned') }}</td>
          <td class="px-5 text-end meta">{{ t('{n}d', { n: ageDays(r.created_at) }) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
