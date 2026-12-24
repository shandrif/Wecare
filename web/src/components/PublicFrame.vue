<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { homeFor, session } from '../api'
import Logo from './Logo.vue'
import LangRow from './LangRow.vue'
import { t } from '../i18n'
</script>

<template>
  <div class="min-h-dvh flex flex-col">
    <header class="h-16 px-4 sm:px-6 md:px-8 flex items-center justify-between gap-2 border-b border-line bg-card">
      <RouterLink to="/" class="rounded-[6px] shrink-0"><Logo /></RouterLink>
      <nav class="min-w-0 flex items-center gap-1">
        <LangRow class="hidden lg:flex me-2" />
        <RouterLink to="/track" class="btn-quiet h-8 min-w-0 max-sm:px-1.5 max-sm:text-[13px] max-sm:leading-[15px] max-sm:whitespace-normal max-sm:text-center">{{ t('Track a report') }}</RouterLink>
        <RouterLink v-if="session.user" :to="homeFor(session.user.role)" class="btn-secondary h-8 shrink-0 max-sm:px-2.5 max-sm:text-[13px]">{{ t('Open VoiceUp') }}</RouterLink>
        <RouterLink v-else to="/login" class="btn-secondary h-8 shrink-0 max-sm:px-2.5 max-sm:text-[13px]">{{ t('Admin') }}</RouterLink>
      </nav>
    </header>
    <div class="lg:hidden border-b border-line bg-card px-3 py-1.5 overflow-x-auto"><LangRow class="w-max mx-auto" /></div>
    <main class="flex-1"><slot /></main>
    <footer class="px-6 md:px-8 py-6 border-t border-line text-[12px] text-ink-3 flex flex-wrap gap-x-6 gap-y-1">
      <span>{{ t('VoiceUp is a reporting and case management tool. It does not give legal advice.') }}</span>
    </footer>
  </div>
</template>
