<script setup lang="ts">
// After Inspira UI: 3D Card and Glare Card (https://inspira-ui.com, MIT). Leans toward the mouse with a soft light; still on touch screens.
import { ref } from 'vue'
import { calm } from '../../home/motion'

const props = withDefaults(defineProps<{ max?: number; light?: string }>(), { max: 4, light: 'rgb(255 255 255 / 0.14)' })
const vars = ref<Record<string, string>>({})
function move(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || calm()) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
  vars.value = { transform: `perspective(900px) rotateX(${(0.5 - y) * props.max}deg) rotateY(${(x - 0.5) * props.max}deg)`, '--x': `${x * 100}%`, '--y': `${y * 100}%`, '--o': '1' }
}
</script>

<template>
  <div class="relative overflow-hidden transition-transform duration-200 ease-out" :style="vars" @pointermove="move" @pointerleave="vars = {}">
    <slot />
    <div class="pointer-events-none absolute inset-0 transition-opacity duration-300" :style="{ opacity: 'var(--o, 0)', background: `radial-gradient(320px circle at var(--x, 50%) var(--y, 50%), ${light}, transparent)` }" />
  </div>
</template>
