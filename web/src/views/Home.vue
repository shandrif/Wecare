<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import FloatingCard from '../components/inspira/FloatingCard.vue'
import RibbonBackground from '../components/inspira/RibbonBackground.vue'
import PublicFrame from '../components/PublicFrame.vue'
import { t } from '../i18n'
import Actions from '../home/Actions.vue'
import Assurance from '../home/Assurance.vue'
import FeedbackStrip from '../home/FeedbackStrip.vue'
import Headline from '../home/Headline.vue'
import HeroVideo from '../home/HeroVideo.vue'
import PhoneScreen from '../home/PhoneScreen.vue'
import { promises } from '../home/content'

const steps = [
  { title: 'Report without an account', body: 'No sign-in needed. You get a complaint number to follow your complaint.' },
  { title: 'Attachments (if needed)', body: 'You can add files to your complaint if they help explain it. They are kept in private storage.' },
  { title: 'Keep your complaint number with you at all times', body: 'To follow it, enter this complaint number and your branch on the Track page' },
  { title: 'Talk to HR without meeting', body: 'Answer questions and send updates through the complaint, with or without an account.' },
]
const at = ref(0)
const items = ref<HTMLElement[]>([])
let io: IntersectionObserver | undefined
onMounted(() => {
  // The step crossing the middle of the window decides what the phone shows
  io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) at.value = items.value.indexOf(e.target as HTMLElement) }, { rootMargin: '-50% 0px -50% 0px' })
  items.value.forEach((x) => io!.observe(x))
})
onUnmounted(() => io?.disconnect())
</script>

<template>
  <PublicFrame>
  <div class="first-screen flex flex-col">
    <section class="relative isolate overflow-hidden flex-1 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] text-white">
      <RibbonBackground class="-z-10" />
      <div class="max-lg:order-2 flex flex-col justify-center px-5 md:px-8 xl:px-12 py-5 md:py-8">
        <Headline />
        <Assurance class="hidden md:block mt-5 text-[15px] leading-[24px] text-white/85" />
        <Actions dark class="mt-5 lg:mt-6" />
      </div>
      <!-- The film runs off the edge of the page behind one long curve -->
      <div class="curve relative overflow-hidden max-lg:h-[25svh] md:max-lg:h-[38svh] lg:min-h-[400px]"><HeroVideo class="absolute inset-0" /></div>
    </section>
    <FeedbackStrip />
  </div>

  <section class="bg-tan text-ink">
    <div class="px-5 md:px-8 max-w-[1080px] mx-auto grid md:grid-cols-[minmax(0,1fr)_340px] gap-x-16">
      <ol>
        <li v-for="(s, i) in steps" :key="s.title" ref="items" class="md:min-h-[78svh] max-md:py-10 flex flex-col justify-center transition-opacity duration-500" :class="at === i ? '' : 'md:opacity-35'">
          <h2 class="text-[28px] leading-[34px] md:text-[44px] md:leading-[50px] font-medium tracking-[-0.02em] text-balance">{{ t(s.title) }}</h2>
          <p class="mt-4 text-[17px] leading-[28px] text-ink/80 max-w-[34rem]">{{ t(s.body) }}</p>
          <BlurReveal class="fade md:hidden mt-7 self-center h-[330px] overflow-hidden"><PhoneScreen :step="i" /></BlurReveal>
        </li>
      </ol>
      <div class="max-md:hidden"><div class="sticky top-0 h-svh flex items-center justify-center"><PhoneScreen :step="at" /></div></div>
    </div>
  </section>

  <section class="px-5 md:px-8 py-14 md:py-24 max-w-[1140px] mx-auto">
    <BlurReveal><h2 class="text-[30px] leading-[36px] md:text-[42px] md:leading-[48px] font-medium tracking-[-0.02em] max-w-[20ch]">{{ t('Your identity is protected') }}</h2></BlurReveal>
    <ul class="mt-10 grid md:grid-cols-6 gap-4 md:gap-7">
      <BlurReveal v-for="(p, i) in promises" :key="p.title" as="li" :delay="(i % 2) * 0.12" :class="[0, 3, 4].includes(i) ? 'md:col-span-4' : 'md:col-span-2'">
        <FloatingCard class="h-full">
          <div class="h-full rounded-[22px] p-6 md:p-8 flex flex-col" :class="[0, 3, 4].includes(i) ? 'bg-[#184c40] text-white' : 'bg-card border border-line'">
          <component :is="p.icon" :size="30" :stroke-width="1.3" />
          <h3 class="mt-auto pt-10 text-[20px] leading-[27px] font-medium">{{ t(p.title) }}</h3>
          <p class="mt-2 text-[15px] leading-[24px] opacity-80 max-w-[30rem]">{{ t(p.body) }}</p>
          </div>
        </FloatingCard>
      </BlurReveal>
    </ul>
  </section>
  </PublicFrame>
</template>

<style scoped>
.fade { mask-image: linear-gradient(#000 70%, transparent); }
.curve { animation: open 1.1s var(--ease-out) both; border-end-start-radius: 72px; }
@media (min-width: 1024px) { .curve { border-end-start-radius: 0; border-start-start-radius: 46% 100%; } }
@keyframes open { from { clip-path: inset(0 0 0 100%); } to { clip-path: inset(0); } }
</style>
