<script setup lang="ts">
// How it works after you send it: shared by every design
import { FileSearch, MessagesSquare } from 'lucide-vue-next'
import BlurReveal from '../components/inspira/BlurReveal.vue'
import { t } from '../i18n'
import Journey from './Journey.vue'

const points = [
  { icon: MessagesSquare, title: 'Talk to HR without meeting', body: 'Answer questions and send updates through the complaint, with or without an account.' },
  { icon: FileSearch, title: 'Attachments (if needed)', body: 'You can add files to your complaint if they help explain it. They are kept in private storage.' },
]
</script>

<template>
  <div class="px-5 md:px-8 py-14 md:py-24 max-w-[1140px] mx-auto grid md:grid-cols-[1fr_minmax(0,440px)] gap-12 md:gap-20 items-center">
    <div class="flex flex-col gap-10">
      <BlurReveal v-for="(p, i) in points" :key="p.title" :delay="i * 0.12">
        <component :is="p.icon" :size="24" :stroke-width="1.5" class="text-accent" />
        <h2 class="mt-3 text-[22px] leading-[30px] font-medium">{{ t(p.title) }}</h2>
        <p class="mt-2 text-[16px] leading-[26px] text-ink-2 max-w-[32rem]">{{ t(p.body) }}</p>
      </BlurReveal>
    </div>
    <BlurReveal :delay="0.15"><Journey /></BlurReveal>
  </div>
</template>
