<script setup lang="ts">
// After Inspira UI: Text Scroll Reveal (https://inspira-ui.com, MIT). Words light up as the page scrolls past them.
import { computed, ref } from 'vue'
import { useProgress } from '../../home/motion'

const props = defineProps<{ text: string }>()
const el = ref<HTMLElement | null>(null)
const p = useProgress(el, 0.85, 0.35)
const words = computed(() => props.text.split(' '))
const lit = (i: number) => 0.2 + 0.8 * Math.min(1, Math.max(0, p.value * (words.value.length + 2) - i))
</script>

<template>
  <p ref="el"><template v-for="(w, i) in words" :key="i"><span :style="{ opacity: lit(i) }">{{ w }}</span>{{ ' ' }}</template></p>
</template>
