<script setup lang="ts">
// Inspira UI: Flickering Grid (https://inspira-ui.com, MIT). Canvas grid of squares that fade in and out.
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{ squareSize?: number; gridGap?: number; flickerChance?: number; color?: string; maxOpacity?: number; class?: string }>(), {
  squareSize: 4, gridGap: 6, flickerChance: 0.3, color: 'rgb(0, 0, 0)', maxOpacity: 0.2,
})
const box = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
let raf = 0, ro: ResizeObserver | undefined, cols = 0, rows = 0, cells = new Float32Array(0), dpr = 1, last = 0

function setup() {
  const el = box.value!, c = canvas.value!
  dpr = window.devicePixelRatio || 1
  c.width = el.clientWidth * dpr; c.height = el.clientHeight * dpr
  c.style.width = el.clientWidth + 'px'; c.style.height = el.clientHeight + 'px'
  const step = props.squareSize + props.gridGap
  cols = Math.ceil(el.clientWidth / step); rows = Math.ceil(el.clientHeight / step)
  cells = new Float32Array(cols * rows).map(() => Math.random() * props.maxOpacity)
  draw()
}
function draw() {
  const ctx = canvas.value!.getContext('2d')!, step = (props.squareSize + props.gridGap) * dpr, s = props.squareSize * dpr
  ctx.clearRect(0, 0, canvas.value!.width, canvas.value!.height)
  ctx.fillStyle = props.color
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    ctx.globalAlpha = cells[i * rows + j]; ctx.fillRect(i * step, j * step, s, s)
  }
  ctx.globalAlpha = 1
}
function tick(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1); last = now
  for (let k = 0; k < cells.length; k++) if (Math.random() < props.flickerChance * dt) cells[k] = Math.random() * props.maxOpacity
  draw(); raf = requestAnimationFrame(tick)
}
onMounted(() => {
  setup()
  ro = new ResizeObserver(setup); ro.observe(box.value!)
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) { last = performance.now(); raf = requestAnimationFrame(tick) }
})
onBeforeUnmount(() => { cancelAnimationFrame(raf); ro?.disconnect() })
</script>

<template>
  <div ref="box" :class="['w-full h-full', props.class]"><canvas ref="canvas" class="pointer-events-none block" /></div>
</template>
