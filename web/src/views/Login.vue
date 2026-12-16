<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { EyeOff, Lock, ShieldCheck, UserRoundX } from 'lucide-vue-next'
import { t } from '../i18n'
import PublicFrame from '../components/PublicFrame.vue'
import LoginForm from '../components/LoginForm.vue'
import FlickeringGrid from '../components/inspira/FlickeringGrid.vue'
import BorderBeam from '../components/inspira/BorderBeam.vue'
import Ripple from '../components/inspira/Ripple.vue'
import CardSpotlight from '../components/inspira/CardSpotlight.vue'
import AuroraBackground from '../components/inspira/AuroraBackground.vue'

// Preview of four designs: /login?v=1 … /login?v=4. The chosen one stays, the others go.
const route = useRoute()
const v = computed(() => String(route.query.v ?? '1'))
const promises = [
  { icon: UserRoundX, text: 'Store, area and regional managers never see who reported' },
  { icon: EyeOff, text: 'Each case is visible only to the team handling it' },
  { icon: ShieldCheck, text: 'Every action on a case is recorded' },
]
</script>

<template>
  <PublicFrame>
    <!-- 1. Split panel with Flickering Grid -->
    <div v-if="v === '1'" class="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-h-[calc(100dvh-64px-69px)]">
      <section class="relative overflow-hidden bg-accent text-white px-6 py-10 md:px-14 md:py-16 flex flex-col justify-end">
        <FlickeringGrid class="absolute inset-0" color="#bfe3d6" :square-size="4" :grid-gap="6" :flicker-chance="0.25" :max-opacity="0.22" />
        <div class="absolute inset-0 bg-gradient-to-t from-accent via-accent/70 to-transparent" />
        <div class="relative max-w-[440px]">
          <p class="text-[13px] text-white/70">{{ t('VoiceUp for teams') }}</p>
          <h2 class="mt-2 text-[28px] leading-[36px] md:text-[34px] md:leading-[42px] font-medium tracking-[-0.01em]">{{ t('Every report handled with care and in confidence') }}</h2>
          <ul class="mt-8 hidden md:flex flex-col gap-3">
            <li v-for="p in promises" :key="p.text" class="flex gap-3 text-white/85"><component :is="p.icon" class="size-[18px] mt-0.5 shrink-0" :stroke-width="1.5" />{{ t(p.text) }}</li>
          </ul>
        </div>
      </section>
      <section class="px-6 py-12 md:px-14 flex items-center justify-center">
        <div class="w-full max-w-[380px] rise">
          <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Staff sign-in') }}</h1>
          <p class="mt-2 text-ink-2">{{ t('For HR, investigation, compliance and leadership teams') }}</p>
          <div class="mt-8"><LoginForm /></div>
          <p class="mt-8 text-[13px] text-ink-3">{{ t('Raising a concern? You do not need an account.') }} <RouterLink to="/report" class="text-accent-ink hover:underline">{{ t('Report without an account') }}</RouterLink></p>
        </div>
      </section>
    </div>

    <!-- 2. Card with Border Beam -->
    <div v-else-if="v === '2'" class="px-4 py-12 md:py-20 flex justify-center">
      <div class="w-full max-w-[420px] rise">
        <div class="relative rounded-[16px] bg-card border border-line p-6 sm:p-8 shadow-[0_1px_2px_rgb(29_27_23/0.05),0_12px_32px_-12px_rgb(29_27_23/0.12)]">
          <BorderBeam :size="180" :duration="9" :border-width="1.5" color-from="#267c68" color-to="#d4b38b" />
          <div class="size-10 rounded-[10px] bg-accent-soft text-accent-ink grid place-items-center"><Lock class="size-[18px]" :stroke-width="1.5" /></div>
          <h1 class="mt-5 text-[26px] leading-[32px] font-medium tracking-[-0.01em]">{{ t('Staff sign-in') }}</h1>
          <p class="mt-2 text-ink-2">{{ t('For HR, investigation, compliance and leadership teams') }}</p>
          <div class="mt-7"><LoginForm /></div>
        </div>
        <div class="mt-4 rounded-[12px] border border-line px-5 py-4 text-[13px] text-ink-2 flex flex-wrap items-center justify-between gap-2">
          <span>{{ t('Raising a concern? You do not need an account.') }}</span>
          <RouterLink to="/report" class="text-accent-ink font-medium hover:underline">{{ t('Report without an account') }}</RouterLink>
        </div>
      </div>
    </div>

    <!-- 3. Ripple behind the mark -->
    <div v-else-if="v === '3'" class="relative overflow-hidden px-4 pb-16">
      <div class="relative h-[240px] md:h-[300px] [mask-image:radial-gradient(ellipse_at_center,#000_35%,transparent_72%)]">
        <Ripple :base-circle-size="96" :space-between-circle="40" :base-circle-opacity="0.5" :circle-opacity-downgrade-ratio="0.07" :number-of-circles="7" circle-class="border-accent/40 bg-accent/[0.04]" />
        <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-16 rounded-[16px] bg-accent text-white grid place-items-center shadow-[0_8px_24px_-8px_rgb(38_124_104/0.6)]">
          <svg viewBox="0 0 32 32" class="size-10" aria-hidden="true"><path d="M11 7.5h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6.2L10.6 25.4a.6.6 0 0 1-1-.45V21.3A4 4 0 0 1 7 17.5v-6a4 4 0 0 1 4-4z" fill="#fff" /><path d="M12 16.6l4-4 4 4" fill="none" stroke="#267c68" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </div>
      </div>
      <div class="relative mx-auto w-full max-w-[380px] text-center rise">
        <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Staff sign-in') }}</h1>
        <p class="mt-2 text-ink-2">{{ t('For HR, investigation, compliance and leadership teams') }}</p>
        <div class="mt-8 text-start"><LoginForm /></div>
        <p class="mt-8 text-[13px] text-ink-3">{{ t('Raising a concern? You do not need an account.') }}<br /><RouterLink to="/report" class="text-accent-ink hover:underline">{{ t('Report without an account') }}</RouterLink></p>
      </div>
    </div>

    <!-- 4. Aurora wash with Spotlight card -->
    <AuroraBackground v-else class="min-h-[calc(100dvh-64px-69px)]">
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
