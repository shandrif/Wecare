<script setup lang="ts">
import { computed, ref } from 'vue'
import Home from '../../src/views/Home.vue'
import Actions from '../../src/home/Actions.vue'
import Assurance from '../../src/home/Assurance.vue'
import HeroVideo from '../../src/home/HeroVideo.vue'
import Grid from './Grid.vue'
import Liquid from './Liquid.vue'
import LiveHeadline from './LiveHeadline.vue'
import Ribbon from './Ribbon.vue'
import Silk from './Silk.vue'

const list = [
  { name: 'Silk', bg: Silk, effect: 'glare' }, { name: 'Liquid', bg: Liquid, effect: 'lift' },
  { name: 'Grid', bg: Grid, effect: 'highlight' }, { name: 'Ribbons', bg: Ribbon, effect: 'spot', dark: true },
] as const
const n = ref(Number(sessionStorage.getItem('sample') ?? 0))
const s = computed(() => list[n.value] as { name: string; bg: typeof Silk; effect: 'glare' | 'lift' | 'highlight' | 'spot'; dark?: boolean })
const pick = (i: number) => { n.value = i; sessionStorage.setItem('sample', String(i)); scrollTo(0, 0) }
</script>

<template>
  <div class="samples">
    <div class="h-11 bg-ink text-white flex items-center justify-center gap-1 px-2 text-[13px]">
      <button v-for="(x, i) in list" :key="x.name" class="h-8 px-3 rounded-[6px] transition-colors" :class="i === n ? 'bg-white text-ink font-medium' : 'text-white/75 hover:text-white'" :aria-pressed="i === n" @click="pick(i)">{{ i + 1 }} {{ x.name }}</button>
    </div>
    <Home>
      <template #hero>
        <section :key="n" class="relative isolate flex-1 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] overflow-hidden" :class="s.dark ? 'text-white' : 'text-ink'">
          <component :is="s.bg" class="-z-10" />
          <div class="max-lg:order-2 flex flex-col justify-center px-5 md:px-8 xl:px-12 py-5 md:py-8">
            <div class="@container"><LiveHeadline :effect="s.effect" class="text-[min(6.2cqi,30px)] lg:text-[min(6.3cqi,42px)]" /></div>
            <Assurance class="hidden md:block mt-5 text-[15px] leading-[24px]" :class="s.dark ? 'text-white/85' : 'text-ink/85'" />
            <Actions :dark="s.dark" class="mt-5 lg:mt-6" />
          </div>
          <div class="curve relative overflow-hidden max-lg:h-[25svh] md:max-lg:h-[38svh] lg:min-h-[400px]"><HeroVideo class="absolute inset-0" /></div>
        </section>
      </template>
    </Home>
  </div>
</template>

<style scoped>
.curve { border-end-start-radius: 72px; }
@media (min-width: 1024px) { .curve { border-end-start-radius: 0; border-start-start-radius: 46% 100%; } }
.samples :deep(.first-screen) { min-height: calc(100svh - 6.9rem - 44px); }
@media (min-width: 1024px) { .samples :deep(.first-screen) { min-height: max(500px, calc(100svh - 4rem - 44px)); } }
</style>
