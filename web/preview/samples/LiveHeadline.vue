<script setup lang="ts">
// The two-language headline, reacting to the pointer. Works on whole words, never single letters, so Arabic, Hindi and Bangla keep their joins.
// glare: after Radiant Text. lift: after Variable Text. highlight: Text Highlight. spot: after Text Hover Effect.
import { onMounted, onUnmounted, ref } from 'vue'
import { locale } from '../../src/i18n'
import { headlines } from '../../src/home/content'
import { calm } from '../../src/home/motion'

const props = defineProps<{ effect: 'glare' | 'lift' | 'highlight' | 'spot' }>()
const el = ref<HTMLElement | null>(null)
const active = ref<Record<number, number>>({ 0: 1, 1: 1 })
let raf = 0, host: HTMLElement | null = null
const to = { x: 0, y: 0, on: 0 }, at = { x: 0, y: 0, on: 0 }
const paint = () => {
  at.x += (to.x - at.x) * 0.16; at.y += (to.y - at.y) * 0.16; at.on += (to.on - at.on) * 0.1
  for (const w of el.value!.querySelectorAll<HTMLElement>('.w')) {
    const x = at.x - w.offsetLeft, y = at.y - w.offsetTop
    if (props.effect === 'lift') {
      const near = at.on * Math.exp(-((x - w.offsetWidth / 2) ** 2 + ((y - w.offsetHeight / 2) * 1.5) ** 2) / 9000)
      w.style.setProperty('--n', near.toFixed(3))
    } else { w.style.setProperty('--x', `${x.toFixed(1)}px`); w.style.setProperty('--y', `${y.toFixed(1)}px`); w.style.setProperty('--n', at.on.toFixed(3)) }
  }
  const moving = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3 || Math.abs(to.on - at.on) > 0.004
  raf = moving ? requestAnimationFrame(paint) : 0
}
const go = () => { if (!raf) raf = requestAnimationFrame(paint) }
const move = (e: PointerEvent) => { const r = el.value!.getBoundingClientRect(); to.x = e.clientX - r.left; to.y = e.clientY - r.top; to.on = 1; go() }
const leave = () => { to.on = 0; go() }
onMounted(() => {
  if (props.effect === 'highlight' || calm()) return
  host = el.value!.closest('section')
  host!.addEventListener('pointermove', move, { passive: true }); host!.addEventListener('pointerdown', move, { passive: true }); host!.addEventListener('pointerleave', leave)
})
onUnmounted(() => { cancelAnimationFrame(raf); host?.removeEventListener('pointermove', move); host?.removeEventListener('pointerdown', move); host?.removeEventListener('pointerleave', leave) })
</script>

<template>
  <h1 ref="el" class="relative tracking-[-0.02em]" :class="effect">
    <span v-for="(h, i) in headlines" :key="h.lang" :lang="h.lang" :dir="h.dir" class="block"
      :class="[h.lang === 'ar' ? 'leading-[1.45] tracking-normal font-arabic' : 'leading-[1.25]', i ? 'mt-4 pt-4 border-t border-current/20' : '', locale === 'fil' ? 'text-[0.82em]' : '']">
      <span v-for="(l, j) in h.lines" :key="l" class="block">
        <span class="line" :class="{ on: active[i] === j }" :style="{ '--d': `${0.5 + i * 0.35}s` }" @pointerenter="active[i] = j">
          <template v-for="(w, k) in l.split(' ')" :key="k"><span class="w" :style="{ animationDelay: `${0.1 + i * 0.35 + j * 0.25 + k * 0.06}s` }">{{ w }}</span>{{ ' ' }}</template>
        </span>
      </span>
    </span>
  </h1>
</template>

<style scoped>
.w { display: inline-block; animation: focus 600ms var(--ease-out) backwards; }
@keyframes focus { from { opacity: 0; filter: blur(8px); translate: 0 8px; } }
.glare .w, .spot .w { padding-block: 0.2em; margin-block: -0.2em; color: transparent; background-clip: text; -webkit-background-clip: text; background-repeat: no-repeat; }
.glare .w { background-color: var(--color-ink); background-image: linear-gradient(105deg, transparent calc(var(--x, -400px) - 110px), rgb(31 122 100 / calc(var(--n, 0))) calc(var(--x, -400px) - 45px), rgb(31 122 100 / calc(var(--n, 0))) calc(var(--x, -400px) + 45px), transparent calc(var(--x, -400px) + 110px)); }
.spot .w { background-color: #fff; background-image: radial-gradient(circle 150px at var(--x, -400px) var(--y, -400px), rgb(242 201 148 / var(--n, 0)) 0 25%, rgb(140 226 200 / var(--n, 0)) 62%, transparent 100%); }
.lift .w { transform: translateY(calc(var(--n, 0) * -5px)) scale(calc(1 + var(--n, 0) * 0.035)); color: color-mix(in oklab, #14614e calc(var(--n, 0) * 100%), var(--color-ink)); }
.highlight :lang(ar) .line { padding-block: 0.12em; }
.highlight .line { line-height: 1.5; padding: 0.1em 0.22em; margin-inline: -0.22em; border-radius: 0.18em; box-decoration-break: clone; -webkit-box-decoration-break: clone;
  background: linear-gradient(#1f6b59, #1f6b59) no-repeat 0 0 / 0% 100%; transition: background-size 650ms var(--ease-out), color 350ms; }
.highlight .line:dir(rtl) { background-position: 100% 0; }
.highlight .line.on { background-size: 100% 100%; color: #fff; animation: sweep 900ms var(--ease-out) var(--d) backwards; }
@keyframes sweep { from { background-size: 0% 100%; color: var(--color-ink); } }
@media (prefers-reduced-motion: reduce) { .w, .highlight .line, .highlight .line.on { animation: none; transition: none; } }
</style>
