<script setup lang="ts">
import { t } from '../i18n'
import { onMounted, ref } from 'vue'
import { api } from '../api'

const data = ref<any>(null)

async function load() { data.value = await api('GET', '/admin/settings') }
onMounted(load)

</script>

<template>
  <div class="max-w-[720px]">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Settings') }}</h1>

    <template v-if="data">
      <section class="card mt-6 p-5">
        <h2 class="text-[15px] font-medium">{{ t('Integrations') }}</h2>
        <p class="mt-1 text-[13px] text-ink-2">{{ t('Set as Worker secrets in Cloudflare. They are never shown here.') }}</p>
        <ul class="mt-4 flex flex-col">
          <li class="py-3 border-t border-line first:border-t-0 flex items-start justify-between gap-4">
            <div>
              <div class="text-[14px]">{{ t('Gemini classification') }}</div>
              <div class="text-[12px] text-ink-3 mt-0.5">{{ t('Secret GEMINI_API_KEY. Suggests severity and the articles each complaint falls under. Used first when set') }}</div>
            </div>
            <span class="text-[13px] whitespace-nowrap flex items-center gap-1.5"><span class="size-1.5 rounded-full" :class="data.integrations.gemini ? 'bg-accent' : 'bg-ink-3'" />{{ t(data.integrations.gemini ? 'Connected' : 'Not set') }}</span>
          </li>
          <li class="py-3 border-t border-line flex items-start justify-between gap-4">
            <div>
              <div class="text-[14px]">{{ t('Claude classification') }}</div>
              <div class="text-[12px] text-ink-3 mt-0.5">{{ t('Secret ANTHROPIC_API_KEY. Without it, keyword rules classify complaints') }}</div>
            </div>
            <span class="text-[13px] whitespace-nowrap flex items-center gap-1.5"><span class="size-1.5 rounded-full" :class="data.integrations.claude ? 'bg-accent' : 'bg-ink-3'" />{{ t(data.integrations.claude ? 'Connected' : 'Not set') }}</span>
          </li>
          <li class="py-3 border-t border-line flex items-start justify-between gap-4">
            <div>
              <div class="text-[14px]">{{ t('Email through Resend') }}</div>
              <div class="text-[12px] text-ink-3 mt-0.5">{{ t('Secret RESEND_API_KEY and variable EMAIL_FROM. Needed for password reset emails and email alerts') }}</div>
            </div>
            <span class="text-[13px] whitespace-nowrap flex items-center gap-1.5"><span class="size-1.5 rounded-full" :class="data.integrations.email ? 'bg-accent' : 'bg-ink-3'" />{{ t(data.integrations.email ? 'Connected' : 'Not set') }}</span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
