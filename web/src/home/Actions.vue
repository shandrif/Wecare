<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight, Heart } from 'lucide-vue-next'
import { t } from '../i18n'

defineProps<{ dark?: boolean }>()
</script>

<template>
  <!-- Tracking and feedback always sit side by side -->
  <div class="grid grid-cols-2 gap-2.5 max-w-[460px]">
    <RouterLink to="/report" class="shine group btn col-span-2 h-11 md:h-12 px-5 relative overflow-hidden" :class="dark ? 'bg-page text-ink' : 'bg-accent text-white hover:bg-accent-ink'">
      {{ t('File a complaint') }}<ArrowRight :size="16" :stroke-width="1.75" class="max-sm:hidden transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
    </RouterLink>
    <RouterLink to="/track" class="btn h-11 md:h-12 px-2 max-sm:text-[13px] max-sm:leading-[16px] max-sm:whitespace-normal text-center border" :class="dark ? 'text-white border-white/30 hover:bg-white/10' : 'text-ink border-line-strong hover:bg-raised'">{{ t('Track my complaint') }}</RouterLink>
    <RouterLink to="/feedback" class="btn h-11 md:h-12 px-2 max-sm:text-[13px] max-sm:leading-[16px] max-sm:whitespace-normal text-center border" :class="dark ? 'text-white border-white/30 hover:bg-white/10' : 'text-ink border-line-strong hover:bg-raised'"><Heart :size="16" :stroke-width="1.75" class="shrink-0 max-sm:hidden" />{{ t('Have positive feedback?') }}</RouterLink>
  </div>
</template>

<style scoped>
/* After Inspira UI: Shimmer Button. One pass of light on hover */
.shine::after { content: ''; position: absolute; inset: 0; translate: -110% 0; background: linear-gradient(100deg, transparent 30%, rgb(255 255 255 / 0.45) 50%, transparent 70%); }
.shine:hover::after { translate: 110% 0; transition: translate 700ms var(--ease-out); }
</style>
