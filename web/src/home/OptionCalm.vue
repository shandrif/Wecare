<script setup lang="ts">
import { ref } from 'vue'
import { ShieldCheck } from 'lucide-vue-next'
import AuroraBackground from '../components/inspira/AuroraBackground.vue'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import CardSpotlight from '../components/inspira/CardSpotlight.vue'
import { t } from '../i18n'
import Actions from './Actions.vue'
import Assurance from './Assurance.vue'
import FeedbackStrip from './FeedbackStrip.vue'
import FollowUp from './FollowUp.vue'
import Headline from './Headline.vue'
import BorderBeam from '../components/inspira/BorderBeam.vue'
import HeroVideo from './HeroVideo.vue'
import { promises } from './content'
import { useProgress } from './motion'

const frame = ref<HTMLElement | null>(null)
const drift = useProgress(frame, 0.2, -0.8)
</script>

<template>
  <div class="first-screen flex flex-col">
    <AuroraBackground class="flex-1 grid items-center">
      <div class="px-5 md:px-8 xl:px-12 py-5 md:py-8 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 lg:gap-14 items-center">
        <div class="max-lg:order-2">
          <Headline layout="stack" class="text-[21px] md:text-[28px] lg:text-[24px] xl:text-[29px] 2xl:text-[36px]" />
          <Assurance class="hidden md:block mt-5 text-[15px] leading-[24px] text-ink-2" />
          <Actions class="mt-5 lg:mt-6" />
        </div>
        <div ref="frame" class="relative aspect-[2/1] md:aspect-video max-h-[62svh] max-lg:max-h-[40svh] w-full overflow-hidden rounded-[18px] md:rounded-[26px] shadow-[0_30px_60px_-24px_rgb(29_27_23/0.45)]">
          <HeroVideo :style="{ transform: `scale(${1 + drift * 0.12})` }" />
          <BorderBeam :size="260" :duration="10" :border-width="3" color-from="#d4b38b" color-to="#3fa58c" />
        </div>
      </div>
    </AuroraBackground>
    <FeedbackStrip />
  </div>

  <section class="px-5 md:px-8 py-14 md:py-24 max-w-[1140px] mx-auto">
    <BlurReveal>
      <ShieldCheck :size="28" :stroke-width="1.5" class="text-accent" />
      <h2 class="mt-4 text-[30px] leading-[36px] md:text-[42px] md:leading-[48px] font-medium tracking-[-0.02em] max-w-[20ch]">{{ t('Speak up safely. Your identity is protected') }}</h2>
      <p class="mt-4 text-[16px] leading-[26px] text-ink-2 max-w-[40rem]">{{ t('Raising a concern should never put your job at risk. This is how we keep what you share private.') }}</p>
    </BlurReveal>
    <ul class="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <BlurReveal v-for="(p, i) in promises" :key="p.title" as="li" :delay="(i % 3) * 0.1">
        <CardSpotlight gradient-color="#bfe3d7" :gradient-opacity="0.55" :gradient-size="260" class="card h-full transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-20px_rgb(29_27_23/0.35)]" slot-class="p-6">
          <component :is="p.icon" :size="24" :stroke-width="1.5" class="text-accent" />
          <h3 class="mt-5 text-[17px] leading-[24px] font-medium">{{ t(p.title) }}</h3>
          <p class="mt-2 text-[15px] leading-[24px] text-ink-2">{{ t(p.body) }}</p>
        </CardSpotlight>
      </BlurReveal>
    </ul>
  </section>
  <section class="bg-card border-t border-line"><FollowUp /></section>
</template>
