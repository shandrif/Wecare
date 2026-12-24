<script setup lang="ts">
// Inspira UI: Interactive Grid Pattern. Squares light up under the pointer and fade slowly; a few light up by themselves so phones see it too.
import { onMounted, onUnmounted, ref } from 'vue'
import { calm } from '../../src/home/motion'

const S = 52, el = ref<HTMLElement | null>(null), cols = ref(0), rows = ref(0)
const lit = ref<Record<number, boolean>>({})
const shade = ref<Record<number, number>>({})
const shades = ['#267c68', '#84c6b2', '#d4b38b', '#fcf9f5']
let ro: ResizeObserver | undefined, timer = 0, host: HTMLElement | null = null, prev = -1
const light = (i: number, ms: number) => {
  shade.value[i] = Math.floor(Math.random() * shades.length)
  lit.value[i] = true
  setTimeout(() => { delete lit.value[i] }, ms)
}
const move = (e: PointerEvent) => {
  const r = el.value!.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / S), y = Math.floor((e.clientY - r.top) / S), i = y * cols.value + x
  if (i === prev) return
  prev = i
  light(i, 260)
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.random() < 0.4 && x + dx >= 0 && x + dx < cols.value) light(i + dx + dy * cols.value, 160)
}
onMounted(() => {
  host = el.value!.parentElement
  ro = new ResizeObserver(() => { cols.value = Math.ceil(el.value!.clientWidth / S); rows.value = Math.ceil(el.value!.clientHeight / S) })
  ro.observe(el.value!)
  if (calm()) return
  host!.addEventListener('pointermove', move, { passive: true }); host!.addEventListener('pointerdown', move, { passive: true })
  timer = window.setInterval(() => { if (!document.hidden) light(Math.floor(Math.random() * cols.value * rows.value), 700) }, 420)
})
onUnmounted(() => { ro?.disconnect(); clearInterval(timer); host?.removeEventListener('pointermove', move); host?.removeEventListener('pointerdown', move) })
</script>
<template>
  <div ref="el" class="absolute inset-0 overflow-hidden bg-[#e6d2b6]" aria-hidden="true">
    <svg class="absolute left-0 top-0" :width="cols * S" :height="rows * S">
      <rect v-for="(_, i) in cols * rows" :key="i" class="cell" :class="{ on: lit[i] }" :x="(i % cols) * S" :y="Math.floor(i / cols) * S" :width="S" :height="S" :style="i in shade ? { fill: shades[shade[i]] } : undefined" />
    </svg>
  </div>
</template>
<style scoped>
.cell { fill: #d4b38b; fill-opacity: 0; stroke: rgb(29 27 23 / 0.09); transition: fill-opacity 1800ms ease-out; }
.cell.on { fill-opacity: 0.6; transition-duration: 120ms; }
</style>
