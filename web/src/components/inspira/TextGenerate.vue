<script setup lang="ts">
// After Inspira UI: Text Generate Effect (https://inspira-ui.com, MIT). Words come into focus one after another.
// Split on spaces only, so Arabic, Hindi and Bangla letters keep their joins.
withDefaults(defineProps<{ words: string; delay?: number; step?: number }>(), { delay: 0, step: 0.06 })
</script>

<template>
  <span><template v-for="(w, i) in words.split(' ')" :key="w + i"><span class="word" :style="{ animationDelay: `${delay + i * step}s` }">{{ w }}</span>{{ ' ' }}</template></span>
</template>

<style scoped>
.word { display: inline-block; animation: focus 600ms var(--ease-out) both; }
@keyframes focus { from { opacity: 0; filter: blur(8px); transform: translateY(8px); } }
@media (prefers-reduced-motion: reduce) { .word { animation: none; } }
</style>
