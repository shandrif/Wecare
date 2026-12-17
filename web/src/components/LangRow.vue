<script setup lang="ts">
import { Languages } from 'lucide-vue-next'
import { LOCALES, locale, setLocale, t } from '../i18n'
</script>

<template>
  <!-- Every language shown at once, each in its own script, so people see which ones are supported -->
  <div class="flex items-center gap-1" role="group" :aria-label="t('Language')">
    <Languages :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0 me-1" aria-hidden="true" />
    <button
      v-for="l in LOCALES"
      :key="l.code"
      type="button"
      :lang="l.code"
      :aria-pressed="locale === l.code"
      class="h-8 px-2.5 rounded-[8px] text-[13px] whitespace-nowrap transition-colors"
      :class="locale === l.code ? 'bg-ink text-page font-medium' : 'text-ink-2 hover:bg-raised hover:text-ink'"
      @click="setLocale(l.code)"
    >{{ l.name }}</button>
  </div>
</template>
