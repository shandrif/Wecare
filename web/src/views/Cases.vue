<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Search } from 'lucide-vue-next'
import { STATUS_LABEL, ageDays, api, session } from '../api'
import RiskTick from '../components/RiskTick.vue'
import StatusPill from '../components/StatusPill.vue'

const route = useRoute()
const router = useRouter()
const filters = reactive({
  view: (route.query.view as string) ?? '', status: (route.query.status as string) ?? '',
  risk: (route.query.risk as string) ?? '', q: (route.query.q as string) ?? '',
})
const rows = ref<any[] | null>(null)
const isInvestigator = session.user?.role === 'investigator'

async function load() {
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][])
  router.replace({ query: Object.fromEntries(qs) })
  rows.value = (await api('GET', `/complaints?${qs}`)).complaints
}
let t: ReturnType<typeof setTimeout>
watch(() => filters.q, () => { clearTimeout(t); t = setTimeout(load, 250) })
watch(() => [filters.view, filters.status, filters.risk], load)
onMounted(load)
</script>

<template>
  <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ isInvestigator ? 'My cases' : 'Cases' }}</h1>
  <p class="mt-1 text-ink-2">{{ isInvestigator ? 'Cases assigned to you' : 'Sorted by risk, then newest first' }}</p>

  <div class="mt-6 flex flex-wrap gap-2">
    <div class="relative w-full sm:w-[260px]">
      <Search :size="16" :stroke-width="1.5" class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input v-model="filters.q" class="input pl-9" placeholder="Search" aria-label="Search by reference or title" />
    </div>
    <select v-model="filters.view" class="input w-auto" aria-label="Open or all">
      <option value="">All cases</option>
      <option value="open">Open only</option>
    </select>
    <select v-model="filters.status" class="input w-auto" aria-label="Status">
      <option value="">Any status</option>
      <option v-for="(label, s) in STATUS_LABEL" :key="s" :value="s">{{ label }}</option>
    </select>
    <select v-if="!isInvestigator" v-model="filters.risk" class="input w-auto" aria-label="Risk">
      <option value="">Any risk</option>
      <option value="critical">Critical</option>
      <option value="high">High</option>
      <option value="medium">Medium</option>
      <option value="low">Low</option>
    </select>
  </div>

  <div class="card mt-4 overflow-x-auto">
    <table class="w-full text-[14px] min-w-[860px]">
      <thead>
        <tr class="text-left text-[12px] text-ink-3 border-b border-line">
          <th class="font-normal px-5 h-10">Reference</th>
          <th class="font-normal px-3">Complaint</th>
          <th class="font-normal px-3">Department</th>
          <th class="font-normal px-3">Status</th>
          <th class="font-normal px-3">Assignee</th>
          <th class="font-normal px-5 text-right">Age</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="rows && !rows.length"><td colspan="6" class="px-5 py-12 text-center text-ink-3">No cases match these filters</td></tr>
        <tr v-for="r in rows ?? []" :key="r.id" class="border-b border-line last:border-0 hover:bg-raised transition-colors cursor-pointer" @click="router.push(`/cases/${r.id}`)">
          <td class="px-5 h-[52px] whitespace-nowrap">
            <span class="inline-flex items-center gap-2.5">
              <RiskTick v-if="!isInvestigator" :level="r.risk_level" :score="r.risk_score" />
              <RouterLink :to="`/cases/${r.id}`" class="docket hover:text-accent-ink" @click.stop>{{ r.id }}</RouterLink>
            </span>
          </td>
          <td class="px-3 max-w-[360px]">
            <div class="truncate font-medium">{{ r.title }}</div>
            <div class="text-[12px] text-ink-3 truncate">{{ r.category_name }}<template v-if="r.anonymous"> · Anonymous</template><template v-if="r.escalated_to"> · Escalated</template></div>
          </td>
          <td class="px-3 text-ink-2 whitespace-nowrap">{{ r.department_name ?? '–' }}</td>
          <td class="px-3"><StatusPill :status="r.status" /></td>
          <td class="px-3 text-ink-2 whitespace-nowrap">{{ r.assignee_name ?? 'Unassigned' }}</td>
          <td class="px-5 text-right meta">{{ ageDays(r.created_at) }}d</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
