<script setup lang="ts">
import { ShieldCheck } from 'lucide-vue-next'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import TracingBeam from '../components/inspira/TracingBeam.vue'
import { t } from '../i18n'
import Actions from './Actions.vue'
import Assurance from './Assurance.vue'
import FeedbackStrip from './FeedbackStrip.vue'
import FollowUp from './FollowUp.vue'
import Headline from './Headline.vue'
import HeroVideo from './HeroVideo.vue'
import { promises } from './content'
</script>

<template>
  <div class="first-screen flex flex-col">
    <section class="flex-1 grid items-center bg-[#184c40] text-white overflow-hidden">
      <!-- The film plays inside the VoiceUp speech bubble -->
      <svg width="0" height="0" class="absolute" aria-hidden="true"><clipPath id="bubble" clipPathUnits="objectBoundingBox">
        <path d="M.07 0H.93Q1 0 1 .11V.77Q1 .88 .93 .88H.30L.17 .985Q.145 1 .145 .97V.88H.07Q0 .88 0 .77V.11Q0 0 .07 0Z" /></clipPath></svg>
      <div class="px-5 md:px-8 xl:px-12 py-5 md:py-8 grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-5 lg:gap-14 items-center">
        <div class="bubble mx-auto w-full max-w-[min(100%,calc(66svh*1.55))] max-lg:max-w-[min(100%,calc(25svh*1.55))]"><HeroVideo /></div>
        <div>
          <Headline layout="stack" class="text-[21px] md:text-[28px] lg:text-[24px] xl:text-[30px] 2xl:text-[38px]" />
          <Assurance class="hidden md:block mt-5 text-[15px] leading-[24px] text-white/80" />
          <Actions dark class="mt-5 lg:mt-6" />
        </div>
      </div>
    </section>
    <FeedbackStrip />
  </div>

  <section class="px-5 md:px-8 py-14 md:py-28 max-w-[1140px] mx-auto grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-10 md:gap-20">
    <div>
      <div class="md:sticky md:top-32">
        <BlurReveal>
          <ShieldCheck :size="30" :stroke-width="1.5" class="text-accent" />
          <h2 class="mt-4 text-[30px] leading-[36px] md:text-[42px] md:leading-[48px] font-medium tracking-[-0.02em]">{{ t('Speak up safely. Your identity is protected') }}</h2>
          <p class="mt-4 text-[16px] leading-[26px] text-ink-2">{{ t('Raising a concern should never put your job at risk. This is how we keep what you share private.') }}</p>
        </BlurReveal>
      </div>
    </div>
    <TracingBeam v-slot="{ progress }">
      <ol>
        <li v-for="(p, i) in promises" :key="p.title" class="relative py-7 md:py-12 transition-opacity duration-500" :class="progress >= (i + 0.35) / promises.length ? '' : 'opacity-45'">
          <span class="absolute -start-10 md:-start-14 top-7 md:top-12 size-6 rounded-full grid place-items-center border-2 transition-colors duration-500"
            :class="progress >= (i + 0.35) / promises.length ? 'bg-accent border-accent' : 'bg-page border-line-strong'"><span class="size-1.5 rounded-full bg-page" /></span>
          <component :is="p.icon" :size="26" :stroke-width="1.5" class="text-accent" />
          <h3 class="mt-3 text-[20px] leading-[28px] md:text-[24px] md:leading-[32px] font-medium">{{ t(p.title) }}</h3>
          <p class="mt-2 text-[16px] leading-[26px] text-ink-2">{{ t(p.body) }}</p>
        </li>
      </ol>
    </TracingBeam>
  </section>
  <section class="bg-accent-soft"><FollowUp /></section>
</template>

<style scoped>
.bubble { aspect-ratio: 1.55; clip-path: url(#bubble); animation: pop 900ms var(--ease-out) both; transform-origin: 15% 100%; }
@keyframes pop { from { opacity: 0; transform: scale(0.86) translateY(20px); } }
</style>
