<script setup lang="ts">
import { Languages } from 'lucide-vue-next'
import { LOCALES, type Locale, locale, setLocale, t } from '../i18n'
</script>

<template>
  <label class="relative btn-quiet h-8 px-2 text-[13px] cursor-pointer">
    <Languages :size="16" :stroke-width="1.5" class="text-ink-3" />
    <span class="sm:hidden">{{ LOCALES.find((l) => l.code === locale)?.short }}</span>
    <span class="hidden sm:inline">{{ LOCALES.find((l) => l.code === locale)?.name }}</span>
    <!-- The native list: each language in its own script, easy to pick on any phone -->
    <select class="absolute inset-0 opacity-0 cursor-pointer" :value="locale" :aria-label="t('Language')"
      @change="setLocale(($event.target as HTMLSelectElement).value as Locale)">
      <option v-for="l in LOCALES" :key="l.code" :value="l.code" :lang="l.code">{{ l.name }}</option>
    </select>
  </label>
</template>
