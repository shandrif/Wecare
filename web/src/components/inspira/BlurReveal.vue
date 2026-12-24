<script setup lang="ts">
// After Inspira UI: Blur Reveal (https://inspira-ui.com, MIT). Content sharpens and rises into place the first time it is seen.
import { onMounted, onUnmounted, ref } from 'vue'

withDefaults(defineProps<{ delay?: number; duration?: number; blur?: string; yOffset?: number; as?: string }>(), { delay: 0, duration: 0.7, blur: '8px', yOffset: 24, as: 'div' })
const el = ref<HTMLElement | null>(null)
const seen = ref(false)
let io: IntersectionObserver | undefined
onMounted(() => {
  io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { seen.value = true; io?.disconnect() } }, { rootMargin: '0px 0px -8% 0px' })
  io.observe(el.value!)
})
onUnmounted(() => io?.disconnect())
</script>

<template>
  <component :is="as" ref="el" class="reveal" :class="{ seen }" :style="{ '--d': `${delay}s`, '--t': `${duration}s`, '--b': blur, '--y': `${yOffset}px` }"><slot /></component>
</template>

<style scoped>
.reveal { opacity: 0; filter: blur(var(--b)); transform: translateY(var(--y)); }
.seen { opacity: 1; filter: none; transform: none; transition: opacity var(--t) var(--ease-out) var(--d), filter var(--t) var(--ease-out) var(--d), transform var(--t) var(--ease-out) var(--d); }
@media (prefers-reduced-motion: reduce) { .reveal { opacity: 1; filter: none; transform: none; } }
</style>
