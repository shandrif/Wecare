<!-- The receipt for a complaint filed without an account: its reference, set like a stamped claim slip -->
<script setup lang="ts">
import { t } from '../i18n'

defineProps<{ id: string; preview?: boolean }>()
</script>

<template>
  <div class="relative card overflow-hidden" :class="preview ? '' : 'shadow-[0_8px_24px_rgba(0,0,0,0.06)]'">
    <div class="px-6 pt-5 pb-4 flex items-start justify-between gap-4">
      <div>
        <div class="text-[12px] text-ink-3">{{ t('Complaint number') }}</div>
        <div class="font-mono text-[26px] leading-[32px] font-medium tracking-[0.04em] mt-1 select-all" dir="ltr">{{ id }}</div>
      </div>
      <div class="shrink-0 mt-1 rotate-[-6deg] border-2 border-accent/70 text-accent rounded-[6px] px-2 py-0.5 font-mono text-[11px] tracking-[0.08em] rtl:font-sans rtl:text-[12px]">
        {{ t('RECEIVED') }}
      </div>
    </div>
    <!-- perforation -->
    <div class="relative h-0 border-t border-dashed border-line-strong mx-4">
      <span v-if="!preview" class="absolute -start-[26px] -top-[10px] size-5 rounded-full bg-page border border-line" />
      <span v-if="!preview" class="absolute -end-[26px] -top-[10px] size-5 rounded-full bg-page border border-line" />
    </div>
    <div class="px-6 pt-4 pb-5 text-[13px] leading-[19px] text-ink-2">
      {{ t('To follow it, enter this complaint number, your employee ID and your branch on the Track page') }}
    </div>
  </div>
</template>
