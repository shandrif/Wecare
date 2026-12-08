<script setup lang="ts">
import { t } from '../i18n'
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api, homeFor, loadSession, session } from '../api'
import PublicFrame from '../components/PublicFrame.vue'

const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await api('POST', '/auth/login', { email: email.value, password: password.value })
    await loadSession()
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : null
    router.push(session.user!.must_change_password ? '/password' : next ?? homeFor(session.user!.role))
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PublicFrame>
    <div class="px-6 py-16 md:py-24 flex justify-center">
      <form class="w-full max-w-[380px] rise" @submit.prevent="submit">
        <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Sign in') }}</h1>
        <p class="mt-2 text-ink-2">{{ t('Use the work email your company registered') }}</p>
        <div class="mt-8 flex flex-col gap-4">
          <div>
            <label class="label" for="email">{{ t('Email') }}</label>
            <input id="email" v-model="email" class="input h-10" type="email" dir="ltr" autocomplete="username" required />
          </div>
          <div>
            <div class="flex items-baseline justify-between">
              <label class="label" for="password">{{ t('Password') }}</label>
              <RouterLink to="/forgot" class="text-[13px] text-accent-ink hover:underline">{{ t('Forgot password') }}</RouterLink>
            </div>
            <input id="password" v-model="password" class="input h-10" type="password" dir="ltr" autocomplete="current-password" required />
          </div>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button class="btn-primary h-10 mt-2" :disabled="busy">{{ t(busy ? 'Signing in' : 'Sign in') }}</button>
        </div>
        <p class="mt-8 text-[13px] text-ink-3">
          {{ t('Prefer not to sign in?') }} <RouterLink to="/report" class="text-accent-ink hover:underline">{{ t('Report without an account') }}</RouterLink>
        </p>
      </form>
    </div>
  </PublicFrame>
</template>
