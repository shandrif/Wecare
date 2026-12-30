<script setup lang="ts">
// The headline in two languages. After Inspira UI's Text Hover Effect: dark shades of HM tan and teal light up in the letters near the pointer.
// Works on whole words, never single letters, so Arabic, Hindi and Bangla keep their joins.
import { onMounted, onUnmounted, ref } from 'vue'
import { locale } from '../i18n'
import { headlines } from './content'
import { calm } from './motion'

const el = ref<HTMLElement | null>(null)
let raf = 0, host: HTMLElement | null = null
const to = { x: 0, y: 0, on: 0 }, at = { x: 0, y: 0, on: 0 }
const paint = () => {
  at.x += (to.x - at.x) * 0.16; at.y += (to.y - at.y) * 0.16; at.on += (to.on - at.on) * 0.1
  for (const w of el.value!.querySelectorAll<HTMLElement>('.word')) {
    w.style.setProperty('--x', `${(at.x - w.offsetLeft).toFixed(1)}px`)
    w.style.setProperty('--y', `${(at.y - w.offsetTop).toFixed(1)}px`)
    w.style.setProperty('--on', at.on.toFixed(3))
  }
  const moving = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3 || Math.abs(to.on - at.on) > 0.004
  raf = moving ? requestAnimationFrame(paint) : 0
}
const go = () => { if (!raf) raf = requestAnimationFrame(paint) }
const move = (e: PointerEvent) => { const r = el.value!.getBoundingClientRect(); to.x = e.clientX - r.left; to.y = e.clientY - r.top; to.on = 1; go() }
const leave = () => { to.on = 0; go() }
onMounted(() => {
  if (calm()) return
  host = el.value!.closest('section')
  host?.addEventListener('pointermove', move, { passive: true })
  host?.addEventListener('pointerdown', move, { passive: true })
  host?.addEventListener('pointerleave', leave)
})
onUnmounted(() => {
  cancelAnimationFrame(raf)
  host?.removeEventListener('pointermove', move)
  host?.removeEventListener('pointerdown', move)
  host?.removeEventListener('pointerleave', leave)
})
</script>

<template>
  <!-- Sized from the column width, so each sentence stays on one line -->
  <div class="@container">
    <h1 ref="el" class="relative tracking-[-0.02em] text-[min(6.2cqi,30px)] lg:text-[min(6.3cqi,42px)]">
      <!-- Filipino runs about half as long again, so it is set a step smaller -->
      <span v-for="(h, i) in headlines" :key="h.lang" :lang="h.lang" :dir="h.dir" class="block"
        :class="[h.lang === 'ar' ? 'leading-[1.45] tracking-normal font-arabic' : 'leading-[1.25]', i ? 'mt-4 pt-4 border-t border-current/20' : '', locale === 'fil' ? 'text-[0.82em]' : '']">
        <span v-for="(l, j) in h.lines" :key="l" class="block">
          <template v-for="(w, k) in l.split(' ')" :key="k"><span class="word" :style="{ animationDelay: `${0.1 + i * 0.35 + j * 0.25 + k * 0.06}s` }">{{ w }}</span>{{ ' ' }}</template>
        </span>
      </span>
    </h1>
  </div>
</template>

<style scoped>
/* The padding keeps marks below the line, such as the dots of ي, inside the painted area */
.word { display: inline-block; padding-block: 0.2em; margin-block: -0.2em; color: transparent; background-clip: text; -webkit-background-clip: text; background-color: #1d1b17;
  background-image: radial-gradient(circle 150px at var(--x, -400px) var(--y, -400px), rgb(107 73 28 / var(--on, 0)) 0 25%, rgb(22 84 68 / var(--on, 0)) 62%, transparent 100%);
  animation: focus 600ms var(--ease-out) backwards; }
@keyframes focus { from { opacity: 0; filter: blur(8px); translate: 0 8px; } }
@media (prefers-reduced-motion: reduce) { .word { animation: none; } }
@media (forced-colors: active) { .word { color: CanvasText; background: none; } }
</style>
