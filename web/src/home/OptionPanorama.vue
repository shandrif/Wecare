<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import { t } from '../i18n'
import Actions from './Actions.vue'
import Assurance from './Assurance.vue'
import FeedbackPill from './FeedbackPill.vue'
import FollowUp from './FollowUp.vue'
import Headline from './Headline.vue'
import HeroVideo from './HeroVideo.vue'
import { promises } from './content'

// A sheet taller than the window is read to its end before the next one covers it
const pile = ref<HTMLElement | null>(null)
let ro: ResizeObserver | undefined
const place = () => {
  for (const el of pile.value?.querySelectorAll<HTMLElement>('.sheet') ?? []) el.style.setProperty('--over', el.offsetHeight > innerHeight ? `${innerHeight - el.offsetHeight}px` : '999px')
}
onMounted(() => { ro = new ResizeObserver(place); pile.value?.querySelectorAll('.sheet').forEach((el) => ro!.observe(el)); addEventListener('resize', place) })
onUnmounted(() => { ro?.disconnect(); removeEventListener('resize', place) })

const sheets = [
  { tone: 'bg-[#184c40] text-white', items: promises.slice(0, 2) },
  { tone: 'bg-tan text-ink', items: promises.slice(2, 4) },
  { tone: 'bg-accent-soft text-ink', items: promises.slice(4, 6) },
]
</script>

<template>
  <!-- A wide film on top, everything to read and press in one bar under it. Each section below is a full sheet that slides over the last -->
  <div class="first-screen flex flex-col bg-accent text-white">
    <div class="relative flex-1 min-h-[24svh] max-lg:min-h-[28svh] overflow-hidden"><HeroVideo class="film absolute inset-0 object-[50%_30%]" /></div>
    <div class="px-5 md:px-8 xl:px-12 pt-5 md:pt-7 pb-[48px] md:pb-[72px]">
      <Headline layout="mirror" class="text-[21px] md:text-[22px] lg:text-[29px] xl:text-[35px]" />
      <div class="mt-4 md:mt-5 md:pt-5 md:border-t border-white/25 flex max-lg:flex-col items-center justify-between gap-x-10 gap-y-4">
        <Assurance class="hidden lg:block text-[14px] leading-[22px] text-white/90 max-w-[34rem]" />
        <div class="flex flex-wrap items-center justify-center gap-2.5 max-md:w-full lg:shrink-0"><Actions dark class="max-md:w-full" /><FeedbackPill class="max-sm:w-full lg:h-12" /></div>
      </div>
    </div>
  </div>

  <div ref="pile" class="relative">
    <section v-for="(s, i) in sheets" :key="i" class="sheet rounded-t-[28px] md:rounded-t-[48px] shadow-[0_-24px_50px_-30px_rgb(29_27_23/0.6)]" :class="s.tone">
      <div class="min-h-[inherit] px-5 md:px-8 py-12 md:py-14 max-w-[1140px] mx-auto flex flex-col justify-center gap-10 md:gap-14">
        <BlurReveal v-if="!i"><h2 class="text-[30px] leading-[36px] md:text-[48px] md:leading-[54px] font-medium tracking-[-0.02em]">{{ t('Speak up safely. Your identity is protected') }}</h2></BlurReveal>
        <div class="grid md:grid-cols-2 gap-10 md:gap-16">
          <BlurReveal v-for="(p, j) in s.items" :key="p.title" :delay="j * 0.15" :y-offset="44">
            <component :is="p.icon" :size="i ? 56 : 40" :stroke-width="1.1" />
            <h3 class="mt-5 text-[24px] leading-[30px] md:text-[32px] md:leading-[39px] font-medium tracking-[-0.01em] text-balance">{{ t(p.title) }}</h3>
            <p class="mt-3 text-[16px] leading-[26px] md:text-[17px] md:leading-[28px] opacity-85">{{ t(p.body) }}</p>
          </BlurReveal>
        </div>
      </div>
    </section>
    <section class="sheet last bg-card rounded-t-[28px] md:rounded-t-[48px]"><FollowUp /></section>
  </div>
</template>

<style scoped>
.sheet { position: sticky; top: min(var(--bar, 0px), var(--over, 999px)); min-height: calc(100svh - var(--bar, 0px)); margin-top: -28px; }
@media (min-width: 768px) { .sheet { margin-top: -48px; } }
.sheet.last { position: relative; top: auto; min-height: 0; }
.film { animation: settle 1.6s var(--ease-out) both; }
@keyframes settle { from { transform: scale(1.12); } }
</style>
