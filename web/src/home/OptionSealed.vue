<script setup lang="ts">
import { computed, ref } from 'vue'
import { LockKeyhole } from 'lucide-vue-next'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import CardSpotlight from '../components/inspira/CardSpotlight.vue'
import { t } from '../i18n'
import Actions from './Actions.vue'
import Assurance from './Assurance.vue'
import FeedbackStrip from './FeedbackStrip.vue'
import FollowUp from './FollowUp.vue'
import Headline from './Headline.vue'
import HeroVideo from './HeroVideo.vue'
import { promises } from './content'
import { part, usePinned } from './motion'

// Scrolling slips the letter in, folds the flap over it, then presses the seal
const section = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const p = usePinned(section, stage)
const letter = computed(() => part(p.value, 0, 0.42))
const flap = computed(() => part(p.value, 0.42, 0.68))
const seal = computed(() => part(p.value, 0.7, 0.82))
</script>

<template>
  <div class="first-screen flex flex-col">
    <section class="ground flex-1 grid items-center overflow-hidden">
      <div class="px-5 md:px-8 xl:px-12 py-5 md:py-8 grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-6 lg:gap-16 items-center">
        <!-- The film as a print clipped to the page -->
        <div class="print justify-self-center w-full lg:max-w-[calc((100svh-var(--bar,0px)-17rem)*1.7)] bg-white p-2 md:p-3 pb-4 md:pb-8 rounded-[6px] shadow-[0_24px_50px_-22px_rgb(29_27_23/0.5)]"><div class="aspect-[2.25/1] md:aspect-video max-lg:max-h-[36svh] w-full overflow-hidden rounded-[3px]"><HeroVideo /></div></div>
        <div>
          <Headline layout="stack" class="text-[21px] md:text-[28px] lg:text-[24px] xl:text-[30px] 2xl:text-[38px]" />
          <Assurance class="hidden md:block mt-5 text-[15px] leading-[24px] text-ink-2" />
          <Actions class="mt-5 lg:mt-6" />
        </div>
      </div>
    </section>
    <FeedbackStrip />
  </div>

  <section ref="section" class="pin bg-[#184c40] text-white">
    <div ref="stage" class="stage overflow-hidden grid items-center">
      <div class="w-full px-5 md:px-8 py-10 max-w-[1140px] mx-auto grid md:grid-cols-2 gap-8 md:gap-16 items-center">
        <div>
          <h2 class="text-[30px] leading-[36px] md:text-[48px] md:leading-[54px] font-medium tracking-[-0.02em]">{{ t('Speak up safely. Your identity is protected') }}</h2>
          <p class="mt-4 text-[16px] leading-[26px] md:text-[18px] md:leading-[29px] text-white/80">{{ t('Raising a concern should never put your job at risk. This is how we keep what you share private.') }}</p>
        </div>
        <div class="envelope relative mx-auto w-full max-w-[290px] md:max-w-[440px] aspect-[1.5] mt-24 md:mt-28" aria-hidden="true">
          <div class="absolute inset-0 rounded-[10px] bg-[#b8925f]" />
          <div class="absolute inset-x-0 top-0 h-[63%] origin-top" :style="{ transform: `perspective(1000px) rotateX(${180 - flap * 180}deg)`, zIndex: flap > 0.5 ? 4 : 1 }">
            <div class="size-full" :class="flap > 0.5 ? 'bg-[#dec09b]' : 'bg-[#c7a273]'" style="clip-path: polygon(0 0, 100% 0, 50% 100%)" /></div>
          <div class="absolute inset-x-[6%] bottom-[6%] h-[88%] rounded-[8px] bg-[#fcf9f5] text-ink p-5 md:p-7 z-[2] shadow-[0_8px_20px_-10px_rgb(29_27_23/0.5)]" :style="{ transform: `translateY(${(1 - letter) * -41}%)` }">
            <div class="text-[11px] md:text-[12px] text-ink-3">{{ t('Complaint number') }}</div>
            <div class="font-mono text-[18px] md:text-[24px] mt-1" dir="ltr">WC-7K2M9QXA</div>
            <i v-for="w in [96, 88, 92, 60]" :key="w" class="block h-2 rounded-full bg-raised mt-3.5" :style="{ width: `${w}%` }" />
          </div>
          <svg class="absolute inset-0 size-full z-[3]" viewBox="0 0 150 100" preserveAspectRatio="none"><path d="M0 0 L75 58 L150 0 V97 Q150 100 147 100 H3 Q0 100 0 97Z" fill="#d4b38b" /><path d="M1 99 L62 48 M149 99 L88 48" stroke="#b8925f" stroke-width=".5" fill="none" /></svg>
          <div class="absolute left-1/2 top-[56%] z-[5] size-16 md:size-20 -ms-8 md:-ms-10 -mt-8 md:-mt-10 rtl:ms-0 rtl:-me-8 rounded-full bg-accent grid place-items-center shadow-[0_8px_18px_-6px_rgb(29_27_23/0.7),inset_0_0_0_5px_rgb(255_255_255/0.16)]" :style="{ opacity: seal, scale: 1.9 - seal * 0.9, rotate: `${(1 - seal) * -25}deg` }"><LockKeyhole :size="30" :stroke-width="1.5" /></div>
        </div>
      </div>
    </div>
  </section>

  <section class="ground">
    <ul class="px-5 md:px-8 py-14 md:py-24 max-w-[1140px] mx-auto grid md:grid-cols-2 gap-4 md:gap-5">
      <BlurReveal v-for="(q, i) in promises" :key="q.title" as="li" :delay="(i % 2) * 0.12">
        <CardSpotlight gradient-color="#e9d3b5" :gradient-opacity="0.7" :gradient-size="280" class="h-full rounded-[8px] bg-white shadow-[0_10px_26px_-18px_rgb(29_27_23/0.5)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_22px_40px_-22px_rgb(29_27_23/0.5)]" slot-class="p-6 md:p-8 flex gap-5">
          <span class="shrink-0 size-12 rounded-full bg-accent text-white grid place-items-center"><component :is="q.icon" :size="22" :stroke-width="1.5" /></span>
          <span><h3 class="text-[19px] leading-[26px] font-medium">{{ t(q.title) }}</h3><p class="mt-2 text-[15px] leading-[24px] text-ink-2">{{ t(q.body) }}</p></span>
        </CardSpotlight>
      </BlurReveal>
    </ul>
  </section>
  <section class="bg-accent-soft"><FollowUp /></section>
</template>

<style scoped>
.ground { background: #ede3d6; }
.print { rotate: -1.6deg; animation: drop 800ms var(--ease-out) both; transition: rotate 500ms var(--ease-out); }
.print:hover { rotate: 0deg; }
@keyframes drop { from { opacity: 0; transform: translateY(-24px) rotate(-5deg); } }
.pin { height: 230svh; }
.stage { position: sticky; top: var(--bar, 0px); min-height: calc(100svh - var(--bar, 0px)); }
@media (prefers-reduced-motion: reduce) { .pin { height: auto; } .stage { position: static; } }
</style>
