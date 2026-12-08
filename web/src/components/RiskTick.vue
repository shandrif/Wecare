<!-- Signature detail: a four-step tick that sits beside a case reference -->
<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../i18n'

const props = defineProps<{ level: string | null; showLabel?: boolean; score?: number | null }>()
const steps = { low: 1, medium: 2, high: 3, critical: 4 } as Record<string, number>
const color = { low: 'bg-risk-low', medium: 'bg-risk-medium', high: 'bg-risk-high', critical: 'bg-risk-critical' } as Record<string, string>
const filled = computed(() => (props.level ? steps[props.level] ?? 0 : 0))
const label = computed(() => t(props.level ? props.level[0].toUpperCase() + props.level.slice(1) : 'Scoring'))
</script>

<template>
  <span class="inline-flex items-center gap-2" :title="level ? t('{level} risk', { level: label }) + (score ? t(', {score} of 10', { score }) : '') : t('Risk not scored yet')">
    <span class="inline-flex items-end gap-[2px]" aria-hidden="true">
      <span v-for="i in 4" :key="i" class="w-[3px] rounded-[1px]"
        :style="{ height: `${4 + i * 2}px` }"
        :class="i <= filled ? color[level!] : 'bg-line-strong'" />
    </span>
    <span v-if="showLabel" class="text-[13px] text-ink-2">{{ label }}<span v-if="score" class="meta ms-1">{{ score }}/10</span></span>
    <span v-else class="sr-only">{{ t('{level} risk', { level: label }) }}</span>
  </span>
</template>
