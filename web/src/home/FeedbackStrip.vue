<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight, Heart } from 'lucide-vue-next'
import { t } from '../i18n'
</script>

<template>
  <!-- The whole strip is one link -->
  <RouterLink to="/feedback" class="group flex items-center justify-between gap-6 bg-accent-soft px-5 md:px-8 xl:px-12 py-3 md:py-4 transition-colors hover:bg-[#cfe8df]">
    <span class="flex items-center gap-3">
      <Heart :size="20" :stroke-width="1.5" class="shrink-0 text-accent-ink transition-[fill,scale] duration-300 group-hover:scale-110 group-hover:fill-accent" />
      <span>
        <span class="block text-[16px] leading-[24px] md:text-[18px] font-medium">{{ t('Have some positive feedback?') }}</span>
        <span class="hidden md:block text-[14px] leading-[22px] text-ink-2">{{ t('Tell us what works well: a helpful manager, a great team, something that made your day. Good news reaches leadership too.') }}</span>
      </span>
    </span>
    <span class="flex items-center gap-2 text-[14px] font-medium text-accent-ink shrink-0"><span class="hidden md:inline">{{ t('Share something positive') }}</span>
      <ArrowRight :size="18" :stroke-width="1.75" class="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" /></span>
  </RouterLink>
</template>
