<script setup lang="ts">
import { locale, t } from '../i18n'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, EyeOff, FileSearch, Heart, History, Lock, MessagesSquare, ShieldCheck, UserRoundCheck, UsersRound } from 'lucide-vue-next'
import PublicFrame from '../components/PublicFrame.vue'
import ReceiptSlip from '../components/ReceiptSlip.vue'

// The headline always shows in two languages: the visitor's own and Arabic (English when the site is in Arabic).
// The Arabic is written here because its dictionary only loads when Arabic is chosen.
const HEADLINE = 'Your identity is kept confidential. Raise any concern without fear.'
const HEADLINE_AR = 'هويتك محفوظة بسرية تامة. قدّم أي ملاحظة أو شكوى دون خوف.'
// One sentence per line, so no line breaks mid-thought (। ends a sentence in Hindi and Bangla)
const sentences = (text: string) => text.match(/[^.।]+[.।]?/g)?.map((x) => x.trim()) ?? [text]
const headlines = computed(() => locale.value === 'ar'
  ? [{ lang: 'ar', text: HEADLINE_AR }, { lang: 'en', text: HEADLINE }]
  : [{ lang: locale.value, text: t('Your identity is kept confidential. Raise any concern without fear.') }, { lang: 'ar', text: HEADLINE_AR }])

const promises = [
  { icon: EyeOff, title: 'Your store and managers never know', body: 'Your store, area manager and regional manager never see who filed or what you wrote.' },
  { icon: UsersRound, title: 'Only a small team sees your name', body: 'Only the people handling your complaint see your name and number, and only so they can reach you.' },
  { icon: UserRoundCheck, title: 'Go straight to leadership', body: 'Prefer HR not to see it? Send your complaint directly to the CEO, COO, CHRO or Operations Director.' },
  { icon: History, title: 'Every view is recorded', body: 'Each time someone opens your complaint it is logged, so access can always be checked.' },
  { icon: Lock, title: 'Kept in private storage', body: 'Your complaint and any files are stored privately and are never shared outside the case team.' },
  { icon: ShieldCheck, title: 'No one should punish you for speaking up', body: 'If anyone treats you badly because you raised a concern, report that too. It will be taken seriously.' },
]

const steps = [
  { label: 'Submitted', when: '3 Dec, 09:14' },
  { label: 'Under review', when: '3 Dec, 11:40' },
  { label: 'Investigation', when: '4 Dec, 10:05' },
]

// Silent loop. Battery and data savers can block autoplay,
// so it tries again on the first tap and when the page comes back into view.
const video = ref<HTMLVideoElement | null>(null)
const start = () => {
  const v = video.value
  if (!v || !v.paused) return
  v.muted = true
  v.play().catch(() => {})
}
const onVisible = () => { if (!document.hidden) start() }
onMounted(() => {
  const v = video.value
  if (!v) return
  v.setAttribute('muted', '')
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
    <!-- The hero and the positive feedback strip share the first screen, so both show without scrolling.
         Desktop: the video fills the hero and the text sits along the bottom, leaving the middle for the film's own title.
         Phone: the video shows on top and the text follows on the same dark panel. -->
    <div class="md:flex md:flex-col md:min-h-[max(520px,calc(100svh-7rem))] lg:min-h-[max(520px,calc(100svh-4rem))]">
      <section class="relative isolate overflow-hidden bg-[#1d1b17] md:flex-1 md:flex md:flex-col md:justify-end">
        <video
          ref="video"
          class="w-full aspect-[2/1] object-cover md:absolute md:inset-0 md:-z-20 md:h-full md:aspect-auto"
          src="/media/hero-8cae377a.mp4"
          poster="/media/hero-poster-8cae377a.jpg"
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
        <!-- Tint: darkest at the bottom where the text sits, fading to clear at the top -->
        <div class="hidden md:block absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(29_27_23/0.95)_0%,rgb(29_27_23/0.72)_30%,rgb(29_27_23/0.3)_62%,rgb(29_27_23/0)_100%)]" />
        <!-- Phone: the bottom of the video fades into the dark panel below it -->
        <div class="md:hidden pointer-events-none absolute inset-x-0 top-0 aspect-[2/1] bg-[linear-gradient(to_top,#1d1b17_0%,rgb(29_27_23/0.55)_35%,rgb(29_27_23/0)_75%)]" />

        <div class="w-full px-5 md:px-8 pt-3 pb-5 md:pt-24 md:pb-10 max-w-[1200px] mx-auto">
          <!-- The two languages mirror each other from opposite edges, on one line; phones centre them -->
          <div class="rise text-white">
            <h1 class="grid gap-3 md:grid-cols-2 md:gap-x-12 lg:gap-x-20 md:items-end text-[21px] md:text-[20px] lg:text-[27px] xl:text-[31px] font-bold tracking-[-0.02em]">
              <span v-for="h in headlines" :key="h.lang" :lang="h.lang" :dir="h.lang === 'ar' ? 'rtl' : 'ltr'"
                class="block max-md:text-center md:text-start" :class="h.lang === 'ar' ? 'leading-[1.4] tracking-normal font-arabic' : 'leading-[1.3]'">
                <span v-for="line in sentences(h.text)" :key="line" class="block text-balance">{{ line }}</span>
              </span>
            </h1>
            <div class="mt-5 md:mt-6 md:pt-6 md:border-t md:border-white/25 flex items-center justify-between gap-x-12 lg:gap-x-20">
              <p class="hidden md:block max-w-[38rem] text-balance text-[15px] leading-[24px] text-white/90">
                <strong class="font-semibold text-white">{{ t('Your identity is never shared with your store, your managers or your coworkers.') }}</strong>
                {{ t('Providing your name is optional. If you choose to, it is seen only by the team handling your complaint.') }}
              </p>
              <div class="flex flex-wrap md:flex-col lg:flex-row lg:flex-nowrap gap-2 md:gap-3 max-md:w-full md:shrink-0">
                <RouterLink to="/report" class="btn h-11 px-3 md:px-5 max-md:grow max-md:text-[13px] bg-page text-ink hover:bg-card">{{ t('Report without an account') }}</RouterLink>
                <RouterLink to="/track" class="btn h-11 px-3 md:px-5 max-md:grow max-md:text-[13px] text-white border border-white/35 hover:bg-white/10">{{ t('Track my complaint') }}</RouterLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Positive feedback: a slim strip closing the first screen. On phones the whole strip is the link -->
      <section class="bg-accent-soft border-b border-line">
        <div class="relative px-5 md:px-8 py-3 md:py-4 max-w-[1200px] mx-auto flex items-center justify-between gap-6">
          <div class="flex items-center gap-3">
            <Heart :size="20" :stroke-width="1.5" class="shrink-0 text-accent-ink" />
            <div>
              <h2 class="text-[16px] leading-[24px] md:text-[18px] md:leading-[26px] font-medium">{{ t('Have some positive feedback?') }}</h2>
              <p class="hidden md:block text-[14px] leading-[22px] text-ink-2">{{ t('Tell us what works well: a helpful manager, a great team, something that made your day. Good news reaches leadership too.') }}</p>
            </div>
          </div>
          <RouterLink to="/feedback" class="shrink-0 max-md:after:absolute max-md:after:inset-0 md:inline-flex md:items-center md:gap-2 md:h-10 md:px-4 md:rounded-[8px] md:bg-card md:border md:border-line-strong md:hover:bg-raised text-[14px] font-medium" :aria-label="t('Share something positive')">
            <ArrowRight :size="20" :stroke-width="1.75" class="md:hidden text-accent-ink rtl:rotate-180" />
            <Heart :size="16" :stroke-width="1.5" class="hidden md:block" /><span class="hidden md:inline">{{ t('Share something positive') }}</span>
          </RouterLink>
        </div>
      </section>
    </div>

    <!-- Phone: the detail that sits beside the headline on wider screens -->
    <p class="md:hidden px-5 pt-8 text-[15px] leading-[24px] text-ink-2">
      <strong class="font-semibold text-ink">{{ t('Your identity is never shared with your store, your managers or your coworkers.') }}</strong>
      {{ t('Providing your name is optional. If you choose to, it is seen only by the team handling your complaint.') }}
    </p>

    <!-- The promise employees need before they speak up -->
    <section class="bg-page">
      <div class="px-6 md:px-8 py-12 md:py-16 max-w-[1200px] mx-auto">
        <div class="flex items-center gap-2.5 text-accent-ink"><ShieldCheck :size="20" :stroke-width="1.5" /><span class="text-[14px] font-medium">{{ t('Your safety comes first') }}</span></div>
        <h2 class="mt-3 text-[26px] leading-[32px] md:text-[32px] md:leading-[40px] font-medium tracking-[-0.01em] rtl:tracking-normal max-w-[24ch]">{{ t('Speak up safely. Your identity is protected') }}</h2>
        <p class="mt-3 text-[15px] leading-[24px] text-ink-2 max-w-[44rem]">{{ t('Raising a concern should never put your job at risk. This is how we keep what you share private.') }}</p>
        <ul class="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-7">
          <li v-for="p in promises" :key="p.title" class="flex gap-3.5">
            <component :is="p.icon" :size="18" :stroke-width="1.5" class="shrink-0 mt-0.5 text-accent-ink" />
            <div>
              <h3 class="text-[15px] font-medium">{{ t(p.title) }}</h3>
              <p class="mt-1 text-[14px] leading-[22px] text-ink-2">{{ t(p.body) }}</p>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <section class="border-t border-line bg-card">
      <div class="px-6 md:px-8 py-12 md:py-16 max-w-[1200px] mx-auto grid md:grid-cols-[1fr_minmax(0,440px)] gap-12 md:gap-16 items-center">
        <div class="flex flex-col gap-8">
          <div>
            <MessagesSquare :size="18" :stroke-width="1.5" class="text-ink-3" />
            <h2 class="mt-3 text-[15px] font-medium">{{ t('Talk to HR without meeting') }}</h2>
            <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2 max-w-[32rem]">{{ t('Answer questions and send updates through the complaint, with or without an account.') }}</p>
          </div>
          <div>
            <FileSearch :size="18" :stroke-width="1.5" class="text-ink-3" />
            <h2 class="mt-3 text-[15px] font-medium">{{ t('Attachments (if needed)') }}</h2>
            <p class="mt-1.5 text-[14px] leading-[22px] text-ink-2 max-w-[32rem]">{{ t('You can add files to your complaint if they help explain it. They are kept in private storage.') }}</p>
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
