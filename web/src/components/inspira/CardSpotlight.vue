<script setup lang="ts">
// Inspira UI: Card Spotlight (https://inspira-ui.com, MIT). A soft light that follows the pointer across a card.
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{ gradientSize?: number; gradientColor?: string; gradientOpacity?: number; slotClass?: string }>(), {
  gradientSize: 200, gradientColor: '#262626', gradientOpacity: 0.8,
})
const x = ref(-props.gradientSize * 10)
const y = ref(-props.gradientSize * 10)
function move(e: PointerEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  x.value = e.clientX - r.left; y.value = e.clientY - r.top
}
function leave() { x.value = y.value = -props.gradientSize * 10 }
const light = computed(() => ({
  background: `radial-gradient(${props.gradientSize}px circle at ${x.value}px ${y.value}px, ${props.gradientColor}, transparent 100%)`,
  opacity: props.gradientOpacity,
}))
</script>

<template>
  <div class="group relative overflow-hidden" @pointermove="move" @pointerleave="leave">
    <div class="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300" :style="light" />
    <div :class="['relative', slotClass]"><slot /></div>
  </div>
</template>
