<script setup lang="ts">
import { t } from '../i18n'
import { ref } from 'vue'
import { api } from '../api'
import PublicFrame from '../components/PublicFrame.vue'

const email = ref('')
const sent = ref<null | { emailEnabled: boolean }>(null)
const error = ref('')

async function submit() {
  error.value = ''
  try {
    sent.value = await api('POST', '/auth/forgot', { email: email.value })
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>

<template>
  <PublicFrame>
    <div class="px-6 py-16 md:py-24 flex justify-center">
      <div class="w-full max-w-[380px] rise">
        <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Reset your password') }}</h1>
        <template v-if="sent">
          <p v-if="sent.emailEnabled" class="mt-4 text-ink-2 leading-[22px]">{{ t('If an account uses {email}, a reset link is on its way. It works for one hour.', { email: '\u2068' + email + '\u2069' }) }}</p>
          <p v-else class="mt-4 text-ink-2 leading-[22px]">{{ t('Email is not set up for this workspace yet. Ask your VoiceUp administrator to reset your password.') }}</p>
        </template>
        <form v-else class="mt-8 flex flex-col gap-4" @submit.prevent="submit">
          <div>
            <label class="label" for="email">{{ t('Work email') }}</label>
            <input id="email" v-model="email" class="input h-10" type="email" dir="ltr" required />
          </div>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button class="btn-primary h-10">{{ t('Send reset link') }}</button>
        </form>
      </div>
    </div>
  </PublicFrame>
</template>
