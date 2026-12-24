<script setup lang="ts">
// After Inspira UI: Tracing Beam (https://inspira-ui.com, MIT). A line beside the content fills as you read down it.
import { ref } from 'vue'
import { useProgress } from '../../home/motion'

const el = ref<HTMLElement | null>(null)
const p = useProgress(el, 0.6, 0.6, true)
</script>

<template>
  <div ref="el" class="relative ps-10 md:ps-14">
    <div class="absolute inset-y-2 start-[11px] w-0.5 rounded-full bg-current opacity-15" />
    <div class="absolute inset-y-2 start-[11px] w-0.5 rounded-full origin-top bg-accent" :style="{ transform: `scaleY(${p})` }" />
    <slot :progress="p" />
  </div>
</template>
