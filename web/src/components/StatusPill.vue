<script setup lang="ts">
import { STATUS_LABEL } from '../api'
import { t } from '../i18n'

defineProps<{ status: string }>()
const done = ['resolved', 'closed']
</script>

<template>
  <span class="inline-flex items-center gap-1.5 h-6 px-2 rounded-[6px] text-[12px] font-medium whitespace-nowrap"
    :class="done.includes(status) ? 'bg-raised text-ink-3' : status === 'action_required' || status === 'reopened' ? 'bg-accent-soft text-accent-ink' : 'bg-raised text-ink-2'">
    <span class="size-1.5 rounded-full" :class="done.includes(status) ? 'bg-ink-3' : 'bg-accent'" />
    {{ t(STATUS_LABEL[status] ?? status) }}
  </span>
</template>
