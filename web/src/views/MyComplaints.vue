<script setup lang="ts">
import { t } from '../i18n'
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { FilePlus2 } from 'lucide-vue-next'
import { api, fmtDate } from '../api'
import { pick } from '../i18n'
import StatusPill from '../components/StatusPill.vue'

const rows = ref<any[] | null>(null)
onMounted(async () => { rows.value = (await api('GET', '/my')).complaints })
</script>

<template>
  <div class="flex items-end justify-between gap-4">
    <div>
      <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('My complaints') }}</h1>
      <p class="mt-1 text-ink-2">{{ t('Complaints you filed while signed in. Ones filed without an account are followed with their reference and employee ID.') }}</p>
    </div>
    <RouterLink to="/my/new" class="btn-primary shrink-0"><FilePlus2 :size="16" :stroke-width="1.5" />{{ t('New complaint') }}</RouterLink>
  </div>

  <div v-if="rows && !rows.length" class="card mt-8 px-6 py-12 text-center">
    <p class="text-[15px] font-medium">{{ t('No complaints yet') }}</p>
    <p class="mt-1 text-ink-2">{{ t('When you raise one, you can follow it and reply to HR here.') }}</p>
  </div>
  <div v-else-if="rows" class="card mt-8 divide-y divide-line">
    <RouterLink v-for="r in rows" :key="r.id" :to="`/my/${r.id}`"
      class="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-raised transition-colors first:rounded-t-[14px] last:rounded-b-[14px]">
      <bdi class="docket text-ink-2 w-[112px]">{{ r.id }}</bdi>
      <span class="flex-1 min-w-[200px] font-medium truncate" dir="auto">{{ r.title }}</span>
      <span class="text-[13px] text-ink-3 w-[160px] truncate">{{ pick(r.category_name, r.category_name_ar) }}</span>
      <StatusPill :status="r.status" />
      <span class="meta w-[96px] text-end">{{ fmtDate(r.updated_at) }}</span>
    </RouterLink>
  </div>
</template>
