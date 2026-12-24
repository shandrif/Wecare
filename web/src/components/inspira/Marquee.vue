<script setup lang="ts">
// After Inspira UI: Marquee (https://inspira-ui.com, MIT). A slow loop that stops under the pointer.
</script>

<template>
  <div class="marquee flex overflow-hidden" dir="ltr">
    <div v-for="n in 2" :key="n" class="track flex shrink-0 items-center" :aria-hidden="n === 2"><slot /></div>
  </div>
</template>

<style scoped>
.track { animation: slide 50s linear infinite; }
.marquee:hover .track { animation-play-state: paused; }
@keyframes slide { to { transform: translateX(-100%); } }
@media (prefers-reduced-motion: reduce) { .marquee { overflow-x: auto; } .track { animation: none; } }
</style>
