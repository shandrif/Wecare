<script setup lang="ts">
// After Inspira UI: Container Scroll (https://inspira-ui.com, MIT). The frame leans back, then stands up flat as you scroll.
import { computed, ref } from 'vue'
import { useProgress } from '../../home/motion'

const el = ref<HTMLElement | null>(null)
const p = useProgress(el, 0.75, 0.12)
const style = computed(() => ({ transform: `perspective(1200px) rotateX(${(1 - p.value) * 22}deg) scale(${0.9 + p.value * 0.1})` }))
</script>

<template><div ref="el"><div class="origin-top will-change-transform" :style="style"><slot /></div></div></template>
