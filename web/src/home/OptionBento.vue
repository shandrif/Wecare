<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight, Heart, MessageSquarePlus, Search } from 'lucide-vue-next'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import Marquee from '../components/inspira/Marquee.vue'
import CardContainer from '../components/inspira/card-3d/CardContainer.vue'
import CardItem from '../components/inspira/card-3d/CardItem.vue'
import { t } from '../i18n'
import Assurance from './Assurance.vue'
import FollowUp from './FollowUp.vue'
import Headline from './Headline.vue'
import HeroVideo from './HeroVideo.vue'
import { promises } from './content'

const tiles = [
  { to: '/report', icon: MessageSquarePlus, title: 'Report without an account', tone: 'bg-accent text-white' },
  { to: '/track', icon: Search, title: 'Track my complaint', tone: 'bg-tan text-ink' },
  { to: '/feedback', icon: Heart, title: 'Have some positive feedback?', tone: 'bg-accent-soft text-accent-ink' },
]
const tones = ['bg-[#1d1b17] text-white', 'bg-accent text-white', 'bg-tan text-ink', 'bg-[#184c40] text-white', 'bg-card text-ink', 'bg-accent-soft text-ink']
</script>

<template>
  <section class="first-screen p-3 md:p-4 grid gap-3 md:gap-4 grid-cols-3 lg:grid-cols-12 grid-rows-[auto_auto_1fr] lg:grid-rows-[minmax(0,1fr)_auto]">
    <div class="tile col-span-3 lg:col-span-7 lg:row-start-1 relative max-lg:aspect-[2/1] max-lg:max-h-[40svh] max-lg:w-full min-h-0 overflow-hidden rounded-[20px]"><HeroVideo class="absolute inset-0" /></div>
    <div class="tile col-span-3 lg:col-span-5 rounded-[20px] bg-[#1d1b17] text-white px-5 py-5 lg:px-8 lg:py-7 flex flex-col justify-center" style="--i: 1">
      <Headline layout="stack" class="text-[21px] md:text-[28px] lg:text-[22px] xl:text-[29px] 2xl:text-[38px]" />
      <Assurance class="hidden md:block mt-5 text-[15px] leading-[24px] text-white/75" />
    </div>
    <RouterLink v-for="(x, i) in tiles" :key="x.to" :to="x.to" class="tile group col-span-1 lg:col-span-4 rounded-[20px]" :style="{ '--i': i + 2 }">
      <CardContainer container-class="h-full" :class="`h-full rounded-[20px] ${x.tone}`">
        <div class="[transform-style:preserve-3d] h-full p-3.5 md:px-6 md:py-5 flex max-md:flex-col md:items-center gap-3 md:gap-4">
          <CardItem :translate-z="22" class="shrink-0"><component :is="x.icon" :size="24" :stroke-width="1.5" /></CardItem>
          <CardItem as="span" :translate-z="14" class="text-[14px] leading-[19px] md:text-[17px] md:leading-[24px] font-medium">{{ t(x.title) }}</CardItem>
          <ArrowRight :size="20" :stroke-width="1.75" class="max-md:hidden ms-auto shrink-0 transition-transform duration-300 group-hover:translate-x-1.5 rtl:rotate-180 rtl:group-hover:-translate-x-1.5" />
        </div>
      </CardContainer>
    </RouterLink>
  </section>

  <Marquee class="border-y border-line-strong py-4 md:py-5">
    <span v-for="p in promises" :key="p.title" class="flex items-center gap-3 px-6 md:px-9 text-[16px] md:text-[20px] font-medium whitespace-nowrap" dir="auto"><component :is="p.icon" :size="20" :stroke-width="1.5" class="text-accent" />{{ t(p.title) }}</span>
  </Marquee>

  <section class="px-5 md:px-8 py-14 md:py-24 max-w-[1140px] mx-auto">
    <BlurReveal>
      <h2 class="text-[30px] leading-[36px] md:text-[46px] md:leading-[52px] font-medium tracking-[-0.02em] max-w-[18ch]">{{ t('Speak up safely. Your identity is protected') }}</h2>
      <p class="mt-4 text-[16px] leading-[26px] text-ink-2 max-w-[40rem]">{{ t('Raising a concern should never put your job at risk. This is how we keep what you share private.') }}</p>
    </BlurReveal>
    <!-- After Inspira UI: Card Stack. Each card slides over the last and leaves its edge showing -->
    <ul class="mt-10 md:mt-14 flex flex-col gap-5">
      <li v-for="(p, i) in promises" :key="p.title" class="sticky rounded-[24px] shadow-[0_-12px_30px_-18px_rgb(29_27_23/0.45)] min-h-[240px] md:min-h-[290px] p-6 md:p-10 flex flex-col justify-between gap-8" :class="tones[i]" :style="{ top: `calc(var(--bar, 0px) + ${24 + i * 14}px)` }">
        <component :is="p.icon" :size="34" :stroke-width="1.25" />
        <div class="grid md:grid-cols-2 gap-x-12 gap-y-3 items-end">
          <h3 class="text-[24px] leading-[30px] md:text-[34px] md:leading-[40px] font-medium tracking-[-0.01em]">{{ t(p.title) }}</h3>
          <p class="text-[16px] leading-[26px] opacity-85">{{ t(p.body) }}</p>
        </div>
      </li>
    </ul>
  </section>
  <section class="bg-card border-t border-line"><FollowUp /></section>
</template>

<style scoped>
.tile { animation: land 700ms var(--ease-out) both; animation-delay: calc(var(--i, 0) * 80ms); }
@keyframes land { from { opacity: 0; transform: translateY(28px) scale(0.97); } }
</style>
