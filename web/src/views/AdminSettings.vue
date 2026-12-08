<script setup lang="ts">
import { pick, t } from '../i18n'
import { onMounted, ref } from 'vue'
import { api } from '../api'

const data = ref<any>(null)
const message = ref('')

async function load() { data.value = await api('GET', '/admin/settings') }
onMounted(load)

async function setMapping(on: boolean) {
  if (on && !confirm(t('With this on, anonymous complaints filed while signed in record who filed them, visible only to super admins. Turn it on?'))) return
  await api('PATCH', '/admin/settings', { anonymous_identity_mapping: on ? 'on' : 'off' })
  message.value = t('Saved')
  await load()
}
</script>

<template>
  <div class="max-w-[720px]">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Settings') }}</h1>
    <p v-if="message" class="mt-2 text-[13px] text-ink-2" role="status">{{ message }}</p>

    <template v-if="data">
      <section class="card mt-6 p-5">
        <h2 class="text-[15px] font-medium">{{ t('Anonymous identity mapping') }}</h2>
        <p class="mt-1 text-[13px] leading-[19px] text-ink-2">
          {{ t('When on, an anonymous complaint filed by a signed-in employee stores who filed it. Only super admins can look it up, and every lookup is audited. Complaints filed from the public page never store an identity. Changing this does not affect complaints already filed.') }}
        </p>
        <div class="mt-4 flex items-center gap-3">
          <span class="text-[13px]">{{ t(data.settings.anonymous_identity_mapping === 'on' ? 'Currently on' : 'Currently off') }}</span>
          <button class="btn-secondary h-8" @click="setMapping(data.settings.anonymous_identity_mapping !== 'on')">
            {{ t(data.settings.anonymous_identity_mapping === 'on' ? 'Turn off' : 'Turn on') }}
          </button>
        </div>
      </section>

      <section class="card mt-4 p-5">
        <h2 class="text-[15px] font-medium">{{ t('Integrations') }}</h2>
        <p class="mt-1 text-[13px] text-ink-2">{{ t('Set as Worker secrets in Cloudflare. They are never shown here.') }}</p>
        <ul class="mt-4 flex flex-col">
          <li class="py-3 border-t border-line first:border-t-0 flex items-start justify-between gap-4">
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
