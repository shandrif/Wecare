<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight, Heart } from 'lucide-vue-next'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import ContainerScroll from '../components/inspira/ContainerScroll.vue'
import TextScrollReveal from '../components/inspira/TextScrollReveal.vue'
import { t } from '../i18n'
import Actions from './Actions.vue'
import Assurance from './Assurance.vue'
import FollowUp from './FollowUp.vue'
import Headline from './Headline.vue'
import BorderBeam from '../components/inspira/BorderBeam.vue'
import HeroVideo from './HeroVideo.vue'
import { promises } from './content'
</script>

<template>
  <section class="bg-[#1d1b17] text-white overflow-hidden">
    <div class="px-5 md:px-8 pt-6 md:pt-10 lg:pt-12 max-w-[1140px] mx-auto">
      <Headline layout="mirror" class="text-[21px] md:text-[21px] lg:text-[28px] xl:text-[31px]" />
      <div class="mt-5 md:mt-7 flex flex-col items-center gap-4">
        <Actions dark class="justify-center max-sm:w-full" />
        <RouterLink to="/feedback" class="group inline-flex items-center gap-2.5 rounded-full bg-accent-soft text-accent-ink ps-4 pe-3.5 h-10 text-[14px] font-medium transition-colors hover:bg-white">
          <Heart :size="16" :stroke-width="1.75" class="transition-[fill] group-hover:fill-accent" />{{ t('Have some positive feedback?') }}
          <ArrowRight :size="16" :stroke-width="1.75" class="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </RouterLink>
      </div>
    </div>
    <ContainerScroll class="mt-6 md:mt-10 px-3 md:px-8 max-w-[1240px] mx-auto">
      <div class="relative aspect-video overflow-hidden rounded-[14px] md:rounded-[26px] ring-1 ring-white/20 ring-offset-4 md:ring-offset-8 ring-offset-[#2b2822]"><HeroVideo /><BorderBeam :size="260" :duration="10" :border-width="3" color-from="#d4b38b" color-to="#3fa58c" /></div>
    </ContainerScroll>
    <div class="px-5 md:px-8 pt-16 md:pt-28 max-w-[1000px] mx-auto">
      <Assurance class="text-[16px] leading-[26px] text-white/75 max-w-[40rem]" />
      <TextScrollReveal :text="t('Raising a concern should never put your job at risk. This is how we keep what you share private.')" class="mt-10 md:mt-14 text-[30px] leading-[1.3] md:text-[50px] md:leading-[1.25] font-medium tracking-[-0.02em]" />
    </div>
    <ul class="px-5 md:px-8 py-16 md:py-28 max-w-[1000px] mx-auto">
      <BlurReveal v-for="p in promises" :key="p.title" as="li" :y-offset="36" class="group border-t border-white/15">
        <div class="py-6 md:py-8 grid md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-6 gap-y-2 items-start transition-transform duration-500 md:group-hover:translate-x-3 md:rtl:group-hover:-translate-x-3">
          <component :is="p.icon" :size="26" :stroke-width="1.5" class="text-[#84c6b2] max-md:mb-1" />
          <h3 class="text-[20px] leading-[28px] md:text-[24px] md:leading-[32px] font-medium">{{ t(p.title) }}</h3>
          <p class="text-[15px] leading-[25px] text-white/70">{{ t(p.body) }}</p>
        </div>
      </BlurReveal>
    </ul>
  </section>
  <FollowUp />
</template>
