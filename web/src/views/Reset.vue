<script setup lang="ts">
import { t } from '../i18n'
import { ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { api } from '../api'
import PublicFrame from '../components/PublicFrame.vue'

const route = useRoute()
const password = ref('')
const done = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  try {
    await api('POST', '/auth/reset', { token: route.query.token, password: password.value })
    done.value = true
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>

<template>
  <PublicFrame>
    <div class="px-6 py-16 md:py-24 flex justify-center">
      <div class="w-full max-w-[380px] rise">
        <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Choose a new password') }}</h1>
        <p v-if="done" class="mt-4 text-ink-2">{{ t('Password updated.') }} <RouterLink to="/login" class="text-accent-ink hover:underline">{{ t('Sign in') }}</RouterLink></p>
        <form v-else class="mt-8 flex flex-col gap-4" @submit.prevent="submit">
          <div>
            <label class="label" for="pw">{{ t('New password') }}</label>
            <input id="pw" v-model="password" class="input h-10" type="password" dir="ltr" autocomplete="new-password" required />
            <p class="mt-1.5 text-[12px] text-ink-3">{{ t('At least 10 characters with letters and numbers') }}</p>
          </div>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button class="btn-primary h-10">{{ t('Save password') }}</button>
        </form>
      </div>
    </div>
  </PublicFrame>
</template>
