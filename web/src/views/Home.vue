<script setup lang="ts">
import { t } from '../i18n'
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { FileSearch, Lock, MessagesSquare, Pause, Play } from 'lucide-vue-next'
import PublicFrame from '../components/PublicFrame.vue'
import ReceiptSlip from '../components/ReceiptSlip.vue'

const steps = [
  { label: 'Submitted', when: '3 Dec, 09:14' },
  { label: 'Under review', when: '3 Dec, 11:40' },
  { label: 'Investigation', when: '4 Dec, 10:05' },
]

// Silent loop with a pause button. Battery and data savers can block autoplay,
// so it tries again on the first tap and when the page comes back into view.
const video = ref<HTMLVideoElement | null>(null)
const playing = ref(false)
const stopped = ref(false) // the visitor pressed pause
const start = () => {
  const v = video.value
  if (!v || stopped.value || !v.paused) return
  v.muted = true
  v.play().catch(() => {})
}
const onVisible = () => { if (!document.hidden) start() }
const toggle = () => {
  const v = video.value
  if (!v) return
  stopped.value = !v.paused
  if (v.paused) start()
  else v.pause()
}
onMounted(() => {
  const v = video.value
  if (!v) return
  v.setAttribute('muted', '')
  v.addEventListener('play', () => (playing.value = true))
  v.addEventListener('pause', () => (playing.value = false))
  start()
  document.addEventListener('pointerdown', start, { once: true, passive: true })
  document.addEventListener('visibilitychange', onVisible)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', start)
  document.removeEventListener('visibilitychange', onVisible)
})
</script>

<template>
  <PublicFrame>
    <!-- Desktop: the video fills the hero and the text sits along the bottom, leaving the middle for the film's own title.
         Phone: the whole frame shows on top and the text follows on the same green. -->
    <section class="relative isolate overflow-hidden bg-[#1d1b17] md:min-h-[max(640px,calc(100svh-4rem))] md:flex md:flex-col md:justify-end">
      <video
        ref="video"
        class="w-full aspect-video object-cover md:absolute md:inset-0 md:-z-20 md:h-full md:aspect-auto"
        src="/media/hero-7e3a3238.mp4"
        poster="/media/hero-poster.jpg"
        muted
        autoplay
        loop
        playsinline
        disablepictureinpicture
        disableremoteplayback
        preload="auto"
        aria-hidden="true"
        tabindex="-1"
      />
      <button type="button" class="absolute top-3 end-3 z-10 size-9 rounded-full bg-[#1d1b17]/45 text-white grid place-items-center hover:bg-[#1d1b17]/65 transition-colors"
        :aria-label="t(playing ? 'Pause video' : 'Play video')" @click="toggle">
        <Pause v-if="playing" :size="16" :stroke-width="1.5" /><Play v-else :size="16" :stroke-width="1.5" />
      </button>
      <div class="hidden md:block absolute inset-0 -z-10 bg-[#1d1b17]/15" />
      <div class="hidden md:block absolute inset-x-0 bottom-0 h-[60%] -z-10 bg-linear-to-t from-[#1d1b17]/95 via-[#1d1b17]/60 to-transparent" />

      <div class="w-full px-6 md:px-8 pt-8 pb-12 md:pt-0 md:pb-16 max-w-[1200px] mx-auto">
        <div class="rise text-white grid md:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] gap-x-16 md:items-end">
          <h1 class="text-[32px] leading-[38px] md:text-[48px] md:leading-[54px] font-medium tracking-[-0.02em] rtl:tracking-normal max-w-[16ch]">
            {{ t('Report a problem at work without fear') }}
          </h1>
          <div>
          <p class="mt-4 md:mt-0 text-[16px] leading-[26px] text-white/80">
            {{ t('Tell HR about unpaid wages, unfair treatment, harassment or unsafe conditions. Your name and employee ID stay with the team handling your complaint, never with your store or managers.') }}
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <RouterLink to="/report" class="btn h-11 px-5 bg-page text-ink hover:bg-card">{{ t('Report without an account') }}</RouterLink>
            <RouterLink to="/login?next=/my/new" class="btn h-11 px-5 text-white border border-white/35 hover:bg-white/10">{{ t('Sign in to report') }}</RouterLink>
          </div>
          </div>
        </div>
      </div>
    </section>

    <section class="border-t border-line bg-card">
      <div class="px-6 md:px-8 py-12 md:py-16 max-w-[1200px] mx-auto grid md:grid-cols-[1fr_minmax(0,440px)] gap-12 md:gap-16 items-center">
        <div class="flex flex-col gap-8">
          <div>
            <Lock :size="18" :stroke-width="1.5" class="text-ink-3" />
            <h2 class="mt-3 text-[15px] font-medium">{{ t('Confidential by design') }}</h2>
            <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2 max-w-[32rem]">{{ t('Your store, area manager and regional manager never see who filed. Only the case team does, so they can reach you.') }}</p>
          </div>
          <div>
            <MessagesSquare :size="18" :stroke-width="1.5" class="text-ink-3" />
            <h2 class="mt-3 text-[15px] font-medium">{{ t('Talk to HR without meeting') }}</h2>
            <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2 max-w-[32rem]">{{ t('Answer questions and send updates through the complaint, with or without an account.') }}</p>
          </div>
          <div>
            <FileSearch :size="18" :stroke-width="1.5" class="text-ink-3" />
            <h2 class="mt-3 text-[15px] font-medium">{{ t('Add evidence') }}</h2>
            <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2 max-w-[32rem]">{{ t('Attach payslips, messages, photos or short videos. Files are kept in private storage.') }}</p>
          </div>
        </div>

        <div class="md:bg-page md:rounded-[20px] md:p-4 md:border md:border-line">
          <ReceiptSlip id="WC-7K2M9QXA" preview />
          <div class="card mt-3 px-6 py-4">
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
  </PublicFrame>
</template>
