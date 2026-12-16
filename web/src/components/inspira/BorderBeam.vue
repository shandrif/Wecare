<script setup lang="ts">
// Inspira UI: Border Beam (https://inspira-ui.com, MIT). A light that travels around its parent's border.
// The parent needs `position: relative` and a border radius.
withDefaults(defineProps<{ size?: number; duration?: number; borderWidth?: number; anchor?: number; colorFrom?: string; colorTo?: string; delay?: number }>(), {
  size: 200, duration: 15, borderWidth: 1.5, anchor: 90, colorFrom: '#ffaa40', colorTo: '#9c40ff', delay: 0,
})
</script>

<template>
  <div
    class="beam"
    aria-hidden="true"
    :style="{ '--size': size, '--duration': duration, '--border-width': borderWidth, '--anchor': anchor, '--color-from': colorFrom, '--color-to': colorTo, '--delay': `-${delay}s` }"
  />
</template>

<style scoped>
.beam {
  pointer-events: none; position: absolute; inset: 0; border-radius: inherit;
  border: calc(var(--border-width) * 1px) solid transparent;
  mask: linear-gradient(transparent, transparent), linear-gradient(#fff, #fff);
  mask-clip: padding-box, border-box; mask-composite: intersect;
}
.beam::after {
  content: ''; position: absolute; aspect-ratio: 1; width: calc(var(--size) * 1px);
  background: linear-gradient(to left, var(--color-from), var(--color-to), transparent);
  offset-anchor: calc(var(--anchor) * 1%) 50%;
  offset-path: rect(0 auto auto 0 round calc(var(--size) * 1px));
  animation: beam calc(var(--duration) * 1s) infinite linear; animation-delay: var(--delay);
}
@keyframes beam { 100% { offset-distance: 100%; } }
@media (prefers-reduced-motion: reduce) { .beam::after { animation: none; } }
</style>
