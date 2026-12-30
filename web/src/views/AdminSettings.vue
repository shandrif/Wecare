<script setup lang="ts">
import { t } from '../i18n'
import { onMounted, ref } from 'vue'
import { HOLDER_LABEL, api } from '../api'

const data = ref<any>(null)
const busy = ref('')
const message = ref<{ target: string; text: string; bad?: boolean } | null>(null)

async function load() { data.value = await api('GET', '/admin/settings') }
onMounted(load)

type Alert = { target: string; name: string | null; title: string | null; emails: string }
const alertName = (a: Alert) => (a.name === null ? t(HOLDER_LABEL[a.target]) : a.title ? t(a.title) : a.name)
async function run(a: Alert, fn: () => Promise<unknown>, ok: string) {
  busy.value = a.target
  message.value = null
  try { await fn(); message.value = { target: a.target, text: ok } }
  catch (e) { message.value = { target: a.target, text: (e as Error).message, bad: true } }
  finally { busy.value = '' }
}
const saveAlert = (a: Alert) => run(a, async () => { a.emails = (await api<{ emails: string }>('PUT', `/admin/alerts/${a.target}`, { emails: a.emails })).emails }, t('Saved'))
const testAlert = (a: Alert) => run(a, () => api('POST', `/admin/alerts/${a.target}/test`), t('Test email sent'))

</script>

<template>
  <div class="max-w-[720px]">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Settings') }}</h1>

    <template v-if="data">
      <section class="card mt-6 p-5">
        <h2 class="text-[15px] font-medium">{{ t('Email alerts') }}</h2>
        <p class="mt-1 text-[13px] text-ink-2">{{ t('Who gets an email when a complaint arrives or is sent to them. Separate several addresses with commas. If empty, it goes to their sign-in email.') }}</p>
        <p v-if="!data.integrations.email" class="mt-3 rounded-[8px] bg-raised px-3 py-2.5 text-[13px]">{{ t('The email service is not connected yet') }}</p>
        <form v-for="a in data.alerts" :key="a.target" class="py-3 mt-1 border-t border-line first-of-type:border-t-0" @submit.prevent="saveAlert(a)">
          <label class="label" :for="a.target">{{ alertName(a) }}</label>
          <div class="flex flex-wrap gap-2">
            <input :id="a.target" v-model="a.emails" class="input flex-1 min-w-[220px]" dir="ltr" autocomplete="off" spellcheck="false" placeholder="name@company.com" />
            <button class="btn-secondary" :disabled="busy === a.target">{{ t('Save') }}</button>
            <button v-if="data.integrations.email" type="button" class="btn-quiet" :disabled="busy === a.target || !a.emails" @click="testAlert(a)">{{ t('Send a test') }}</button>
          </div>
          <p v-if="message && message.target === a.target" class="mt-1.5 text-[13px]" :class="message.bad ? 'error' : 'text-ink-2'" role="status">{{ message.text }}</p>
        </form>
      </section>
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
              <div class="text-[14px]">{{ t('Email through Cloudflare') }}</div>
              <div class="text-[12px] text-ink-3 mt-0.5">{{ t('Sent by the domain connector in Cloudflare. Needed for password reset emails and email alerts') }}</div>
            </div>
            <span class="text-[13px] whitespace-nowrap flex items-center gap-1.5"><span class="size-1.5 rounded-full" :class="data.integrations.email ? 'bg-accent' : 'bg-ink-3'" />{{ t(data.integrations.email ? 'Connected' : 'Not set') }}</span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
