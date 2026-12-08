<script setup lang="ts">
import { t } from '../i18n'
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { FileSearch, Lock, MessagesSquare } from 'lucide-vue-next'
import PublicFrame from '../components/PublicFrame.vue'
import ReceiptSlip from '../components/ReceiptSlip.vue'

const steps = [
  { label: 'Submitted', when: '3 Dec, 09:14' },
  { label: 'Under review', when: '3 Dec, 11:40' },
  { label: 'Investigation', when: '4 Dec, 10:05' },
]

// Muted background loop. Left on its poster frame for people who ask for reduced motion.
const video = ref<HTMLVideoElement | null>(null)
onMounted(() => {
  const v = video.value
  if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  v.muted = true
  v.play().catch(() => {})
})
</script>

<template>
  <PublicFrame>
    <section class="relative isolate overflow-hidden bg-[#0d241d] min-h-[calc(100svh-4rem)] md:min-h-[640px] flex items-center">
      <video
        ref="video"
        class="absolute inset-0 -z-20 size-full object-cover"
        src="/media/hero.mp4"
        poster="/media/hero-poster.jpg"
        muted
        loop
        playsinline
        preload="auto"
        aria-hidden="true"
        tabindex="-1"
      />
      <!-- One green tint over the scene, deeper on the side the text sits on -->
      <div class="absolute inset-0 -z-10 bg-[#0d241d]/35" />
      <div class="absolute inset-0 -z-10 bg-linear-to-r rtl:bg-linear-to-l from-[#0d241d]/85 via-[#0d241d]/45 to-transparent" />

      <div class="w-full px-6 md:px-8 py-16 md:py-20 max-w-[1200px] mx-auto grid md:grid-cols-[1fr_minmax(0,440px)] gap-12 md:gap-16 items-center">
        <div class="rise text-white">
          <h1 class="text-[36px] leading-[42px] md:text-[52px] md:leading-[56px] font-medium tracking-[-0.02em] rtl:tracking-normal max-w-[16ch]">
            {{ t('Report a problem at work without fear') }}
          </h1>
          <p class="mt-5 text-[18px] leading-[28px] text-white/80 max-w-[36rem]">
            {{ t('Tell HR about unpaid wages, unfair treatment, harassment or unsafe conditions. Your name and employee ID stay with the team handling your complaint, never with your store or managers.') }}
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <RouterLink to="/report" class="btn h-11 px-5 bg-white text-ink hover:bg-white/90">{{ t('Report without an account') }}</RouterLink>
            <RouterLink to="/login?next=/my/new" class="btn h-11 px-5 text-white border border-white/35 hover:bg-white/10">{{ t('Sign in to report') }}</RouterLink>
          </div>
        </div>

        <div class="relative rise hidden sm:block" style="animation-delay: 80ms">
          <div class="shadow-[0_24px_48px_-16px_rgba(0,0,0,0.45)] rounded-[16px]">
            <ReceiptSlip id="WC-7K2M9QXA" pin="48210937" preview />
          </div>
          <div class="card mt-3 px-6 py-4 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.45)]">
            <div class="text-[12px] text-ink-3 mb-3">{{ t('Progress you can follow') }}</div>
            <ol class="relative">
              <li v-for="(s, i) in steps" :key="s.label" class="flex items-center gap-3 h-8">
                <span class="size-2 rounded-full" :class="i === steps.length - 1 ? 'bg-accent ring-4 ring-accent-soft' : 'bg-ink-3'" />
                <span class="text-[14px]" :class="i === steps.length - 1 ? 'text-ink font-medium' : 'text-ink-2'">{{ t(s.label) }}</span>
                <span class="meta ms-auto">{{ t(s.when) }}</span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>

    <section class="border-t border-line bg-card">
      <div class="px-6 md:px-8 py-12 max-w-[1200px] mx-auto grid md:grid-cols-3 gap-8">
        <div>
          <Lock :size="18" :stroke-width="1.5" class="text-ink-3" />
          <h2 class="mt-3 text-[15px] font-medium">{{ t('Confidential by design') }}</h2>
          <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2">{{ t('Your store, area manager and regional manager never see who filed. Only the case team does, so they can reach you.') }}</p>
        </div>
        <div>
          <MessagesSquare :size="18" :stroke-width="1.5" class="text-ink-3" />
          <h2 class="mt-3 text-[15px] font-medium">{{ t('Talk to HR without meeting') }}</h2>
          <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2">{{ t('Answer questions and send updates through the complaint, with or without an account.') }}</p>
        </div>
        <div>
          <FileSearch :size="18" :stroke-width="1.5" class="text-ink-3" />
          <h2 class="mt-3 text-[15px] font-medium">{{ t('Add evidence') }}</h2>
          <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2">{{ t('Attach payslips, messages, photos or short videos. Files are kept in private storage.') }}</p>
        </div>
      </div>
    </section>
  </PublicFrame>
</template>
