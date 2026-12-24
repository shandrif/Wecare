<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight, Heart } from 'lucide-vue-next'
import { t } from '../i18n'
</script>

<template>
  <RouterLink to="/feedback" class="group inline-flex items-center justify-center gap-2.5 rounded-full bg-accent-soft text-accent-ink ps-4 pe-3.5 h-10 text-[14px] font-medium transition-colors hover:bg-white">
    <Heart :size="16" :stroke-width="1.75" class="transition-[fill] group-hover:fill-accent" />{{ t('Have some positive feedback?') }}
    <ArrowRight :size="16" :stroke-width="1.75" class="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
  </RouterLink>
</template>
