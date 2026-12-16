<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { EyeOff, ShieldCheck, UserRoundX } from 'lucide-vue-next'
import { t } from '../i18n'
import PublicFrame from '../components/PublicFrame.vue'
import LoginForm from '../components/LoginForm.vue'
import CardSpotlight from '../components/inspira/CardSpotlight.vue'
import AuroraBackground from '../components/inspira/AuroraBackground.vue'

const promises = [
  { icon: UserRoundX, text: 'Store, area and regional managers never see who reported' },
  { icon: EyeOff, text: 'Each case is visible only to the team handling it' },
  { icon: ShieldCheck, text: 'Every action on a case is recorded' },
]
</script>

<template>
  <PublicFrame>
    <AuroraBackground class="min-h-[calc(100dvh-64px-69px)]">
      <div class="px-4 py-12 md:py-20 grid md:grid-cols-[minmax(0,1fr)_420px] gap-10 md:gap-16 max-w-[1040px] mx-auto items-center">
        <div class="rise">
          <p class="text-[13px] text-accent-ink font-medium">{{ t('VoiceUp for teams') }}</p>
          <h2 class="mt-2 text-[30px] leading-[38px] md:text-[40px] md:leading-[48px] font-medium tracking-[-0.015em] max-w-[460px]">{{ t('Every report handled with care and in confidence') }}</h2>
          <ul class="mt-8 hidden md:flex flex-col gap-3 text-ink-2">
            <li v-for="p in promises" :key="p.text" class="flex gap-3"><component :is="p.icon" class="size-[18px] mt-0.5 shrink-0 text-accent-ink" :stroke-width="1.5" />{{ t(p.text) }}</li>
          </ul>
        </div>
        <CardSpotlight class="rounded-[16px] bg-card/90 backdrop-blur border border-line shadow-[0_12px_40px_-16px_rgb(29_27_23/0.25)] rise" slot-class="p-6 sm:p-8" gradient-color="#dcefe8" :gradient-size="260" :gradient-opacity="0.9">
          <h1 class="text-[26px] leading-[32px] font-medium tracking-[-0.01em]">{{ t('Staff sign-in') }}</h1>
          <p class="mt-2 text-ink-2">{{ t('For HR, investigation, compliance and leadership teams') }}</p>
          <div class="mt-7"><LoginForm /></div>
          <p class="mt-6 pt-5 border-t border-line text-[13px] text-ink-3">{{ t('Raising a concern? You do not need an account.') }} <RouterLink to="/report" class="text-accent-ink hover:underline">{{ t('Report without an account') }}</RouterLink></p>
        </CardSpotlight>
      </div>
    </AuroraBackground>
  </PublicFrame>
</template>
