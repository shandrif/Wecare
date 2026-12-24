<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import TextGenerate from '../components/inspira/TextGenerate.vue'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import { isRtl, locale, t } from '../i18n'
import Actions from './Actions.vue'
import Assurance from './Assurance.vue'
import FeedbackStrip from './FeedbackStrip.vue'
import FollowUp from './FollowUp.vue'
import HeroVideo from './HeroVideo.vue'
import { headlines, promises } from './content'
import { usePinned } from './motion'

// Scrolling down carries the promises sideways. Phones, and people who prefer less motion, swipe them instead.
const section = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const track = ref<HTMLElement | null>(null)
const p = usePinned(section, stage)
const spare = ref(0)
const measure = () => {
  const el = track.value
  // Overflow leaves out the padding after the last card, so it is added back
  if (el) spare.value = Math.max(0, el.scrollWidth - el.clientWidth + parseFloat(getComputedStyle(el).paddingInlineEnd))
}
onMounted(() => { measure(); addEventListener('resize', measure) })
onUnmounted(() => removeEventListener('resize', measure))
const x = computed(() => `translate3d(${(isRtl.value ? 1 : -1) * p.value * spare.value}px, 0, 0)`)
const tones = ['bg-accent text-white', 'bg-card text-ink', 'bg-[#1d1b17] text-white', 'bg-tan text-ink', 'bg-[#184c40] text-white', 'bg-accent-soft text-ink']
</script>

<template>
  <div class="first-screen flex flex-col">
    <!-- The two languages stand either side of the film, like the two people in it -->
    <section class="flex-1 bg-tan text-ink overflow-hidden grid items-end lg:grid-cols-[minmax(0,1fr)_minmax(0,46vw)_minmax(0,1fr)] gap-x-10 xl:gap-x-14 px-5 md:px-8 xl:px-12">
      <h1 class="contents tracking-[-0.02em]">
        <span v-for="(h, i) in headlines" :key="h.lang" :lang="h.lang" :dir="h.dir" class="block max-lg:text-center lg:self-center font-bold text-[21px] md:text-[27px] lg:text-[24px] xl:text-[29px] 2xl:text-[38px]"
          :class="[h.lang === 'ar' ? 'leading-[1.4] tracking-normal font-arabic' : 'leading-[1.22]', i ? 'lg:order-3 max-lg:mt-2' : 'lg:order-1 max-lg:pt-5', locale === 'fil' ? '!text-[17px] md:!text-[22px]' : '']">
          <TextGenerate v-for="(l, j) in h.lines" :key="l" :words="l" :delay="0.1 + i * 0.3 + j * 0.25" class="block text-balance lg:mb-2" />
        </span>
      </h1>
      <div class="arch max-lg:order-last lg:order-2 self-end mx-auto w-full max-lg:mt-4 max-lg:max-w-[440px] max-lg:h-[25svh] md:max-lg:h-[36svh] md:max-lg:max-w-[600px] lg:h-[calc(100svh-var(--bar,0px)-15rem)] lg:min-h-[330px] overflow-hidden"><HeroVideo /></div>
      <Actions class="lg:hidden mt-4 justify-center" />
    </section>
    <div class="max-lg:hidden bg-[#1d1b17] text-white px-8 xl:px-12 py-4 flex items-center justify-between gap-10">
      <Assurance class="text-[14px] leading-[22px] text-white/80 max-w-[44rem]" /><Actions dark class="shrink-0 !flex-nowrap" />
    </div>
    <FeedbackStrip class="lg:!py-2.5" />
  </div>

  <section ref="section" class="side" :style="{ '--room': `${spare}px` }">
    <div ref="stage" class="stage py-14 flex flex-col justify-center gap-8 md:gap-10 overflow-hidden">
      <BlurReveal class="px-5 md:px-8 xl:px-12">
        <h2 class="text-[30px] leading-[36px] md:text-[42px] md:leading-[48px] font-medium tracking-[-0.02em]">{{ t('Speak up safely. Your identity is protected') }}</h2>
        <p class="mt-3 text-[16px] leading-[26px] text-ink-2">{{ t('Raising a concern should never put your job at risk. This is how we keep what you share private.') }}</p>
      </BlurReveal>
      <ul ref="track" class="track flex gap-4 md:gap-5 px-5 md:px-8 xl:px-12" :style="{ '--x': x }" tabindex="0" :aria-label="t('Speak up safely. Your identity is protected')">
        <li v-for="(q, i) in promises" :key="q.title" class="slide shrink-0 w-[78vw] max-w-[320px] md:w-[380px] md:max-w-none min-h-[300px] md:min-h-[320px] rounded-t-[160px] rounded-b-[20px] px-8 pt-14 pb-8 flex flex-col text-center items-center" :class="tones[i]">
          <component :is="q.icon" :size="34" :stroke-width="1.25" />
          <h3 class="mt-auto pt-6 text-[21px] leading-[28px] md:text-[24px] md:leading-[31px] font-medium">{{ t(q.title) }}</h3>
          <p class="mt-3 text-[15px] leading-[24px] opacity-85">{{ t(q.body) }}</p>
        </li>
      </ul>
      <div class="bar mx-5 md:mx-8 xl:mx-12 h-0.5 bg-line-strong"><div class="h-full bg-accent origin-left rtl:origin-right" :style="{ transform: `scaleX(${p})` }" /></div>
    </div>
  </section>
  <section class="bg-card border-t border-line"><FollowUp /></section>
</template>

<style scoped>
.arch { border-radius: 24vw 24vw 0 0 / 60% 60% 0 0; animation: grow 1s var(--ease-out) both; transform-origin: 50% 100%; }
@keyframes grow { from { transform: translateY(18%); opacity: 0; } }
.track { overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
.slide { scroll-snap-align: center; }
.bar { display: none; }
@media (min-width: 1024px) and (prefers-reduced-motion: no-preference) {
  .side { height: calc(100svh + var(--room, 0px)); }
  .stage { position: sticky; top: var(--bar, 0px); height: calc(100svh - var(--bar, 0px)); }
  .track { overflow: visible; }
  .slide { transform: var(--x); will-change: transform; }
  .bar { display: block; }
}
</style>
