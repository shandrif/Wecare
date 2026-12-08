<script setup lang="ts">
import { pick, t } from '../i18n'
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api, fmtDateTime } from '../api'

const entries = ref<any[]>([])
const filter = ref('')
const more = ref(true)

async function load(reset = true) {
  const qs = new URLSearchParams()
  if (filter.value.trim()) qs.set('entity_id', filter.value.trim().toUpperCase())
  if (!reset && entries.value.length) qs.set('before', String(entries.value[entries.value.length - 1].id))
  const page = (await api('GET', `/admin/audit?${qs}`)).entries
  entries.value = reset ? page : [...entries.value, ...page]
  more.value = page.length === 100
}
onMounted(() => load())

const label = (a: string) => a.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
function detail(d: string | null) {
  if (!d) return ''
  return Object.entries(JSON.parse(d)).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ')
}
</script>

<template>
  <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Audit log') }}</h1>
  <p class="mt-1 text-ink-2">{{ t('Every action, newest first. Entries cannot be edited or deleted.') }}</p>

  <form class="mt-6 flex gap-2 max-w-[420px]" @submit.prevent="load()">
    <input v-model="filter" class="input font-mono" placeholder="WC-XXXXXXXX" dir="ltr" :aria-label="t('Filter by complaint reference')" />
    <button class="btn-secondary">{{ t('Filter') }}</button>
  </form>

  <div class="card mt-4 overflow-x-auto">
    <table class="w-full text-[13px] min-w-[860px]">
      <thead>
        <tr class="text-start text-[12px] text-ink-3 border-b border-line">
          <th class="font-normal px-5 h-10 w-[150px]">{{ t('When') }}</th>
          <th class="font-normal px-3">{{ t('Who') }}</th>
          <th class="font-normal px-3">{{ t('Action') }}</th>
          <th class="font-normal px-3">{{ t('Item') }}</th>
          <th class="font-normal px-5">{{ t('Detail') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="e in entries" :key="e.id" class="border-b border-line last:border-0 align-top">
          <td class="px-5 py-2.5 meta whitespace-nowrap">{{ fmtDateTime(e.at) }}</td>
          <td class="px-3 py-2.5">{{ e.actor_name ?? t(e.actor_role === 'anonymous' ? 'Anonymous reporter' : e.actor_role === 'system' ? 'System' : 'Unknown') }}</td>
          <td class="px-3 py-2.5">{{ label(e.action) }}</td>
          <td class="px-3 py-2.5 whitespace-nowrap">
            <RouterLink v-if="e.entity === 'complaint'" :to="`/cases/${e.entity_id}`" class="docket text-[12px] hover:text-accent-ink" dir="ltr">{{ e.entity_id }}</RouterLink>
            <span v-else class="text-ink-2">{{ e.entity }}<template v-if="e.entity_id"> {{ e.entity_id }}</template></span>
          </td>
          <td class="px-5 py-2.5 text-ink-2 font-mono text-[12px] text-start" dir="ltr">{{ detail(e.detail) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <button v-if="more && entries.length" class="btn-secondary mt-4" @click="load(false)">{{ t('Load older') }}</button>
</template>
