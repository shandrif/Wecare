<script setup lang="ts">
// Inspira UI: Ripple (https://inspira-ui.com, MIT). Rings that pulse outward behind a centred element.
withDefaults(defineProps<{ baseCircleSize?: number; baseCircleOpacity?: number; spaceBetweenCircle?: number; circleOpacityDowngradeRatio?: number; circleClass?: string; waveSpeed?: number; numberOfCircles?: number }>(), {
  baseCircleSize: 210, baseCircleOpacity: 0.24, spaceBetweenCircle: 70, circleOpacityDowngradeRatio: 0.03, waveSpeed: 80, numberOfCircles: 7,
})
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
    <span
      v-for="i in numberOfCircles"
      :key="i"
      :class="['ripple absolute left-1/2 top-1/2 rounded-full border', circleClass]"
      :style="{
        width: `${baseCircleSize + (i - 1) * spaceBetweenCircle}px`,
        height: `${baseCircleSize + (i - 1) * spaceBetweenCircle}px`,
        opacity: Math.max(baseCircleOpacity - (i - 1) * circleOpacityDowngradeRatio, 0),
        animationDelay: `${(i - 1) * waveSpeed}ms`,
      }"
    />
  </div>
</template>

<style scoped>
.ripple { transform: translate(-50%, -50%) scale(1); animation: ripple 3.4s ease infinite; }
@keyframes ripple { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(0.92); } }
@media (prefers-reduced-motion: reduce) { .ripple { animation: none; } }
</style>
