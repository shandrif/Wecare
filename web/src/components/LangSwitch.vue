<script setup lang="ts">
import { locale, setLocale } from '../i18n'
</script>

<template>
  <button class="btn-quiet h-8 px-2 text-[13px]" :lang="locale === 'ar' ? 'en' : 'ar'"
    :aria-label="locale === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'"
    @click="setLocale(locale === 'ar' ? 'en' : 'ar')">
    <span class="sm:hidden">{{ locale === 'ar' ? 'EN' : 'ع' }}</span>
    <span class="hidden sm:inline">{{ locale === 'ar' ? 'English' : 'العربية' }}</span>
  </button>
</template>
