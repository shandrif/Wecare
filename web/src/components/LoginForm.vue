<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Eye, EyeOff } from 'lucide-vue-next'
import { t } from '../i18n'
import { api, homeFor, loadSession, session } from '../api'

defineProps<{ dark?: boolean }>()
const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const show = ref(false)
const error = ref('')
const busy = ref(false)

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await api('POST', '/auth/login', { email: email.value.trim(), password: password.value })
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
  <form class="flex flex-col gap-4" @submit.prevent="submit">
    <div>
      <label class="label" for="email">{{ t('Sign-in ID') }}</label>
      <input id="email" v-model="email" class="input h-11" type="text" inputmode="email" dir="ltr" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="name@voiceup" required />
    </div>
    <div>
      <div class="flex items-baseline justify-between">
        <label class="label" for="password">{{ t('Password') }}</label>
        <RouterLink to="/forgot" class="text-[13px] text-accent-ink hover:underline">{{ t('Forgot password') }}</RouterLink>
      </div>
      <div class="relative" dir="ltr">
        <input id="password" v-model="password" class="input h-11 pr-11" :type="show ? 'text' : 'password'" dir="ltr" autocomplete="current-password" required />
        <button type="button" class="absolute inset-y-0 right-0 w-11 grid place-items-center text-ink-3 hover:text-ink rounded-r-[8px]" :aria-label="t(show ? 'Hide password' : 'Show password')" :aria-pressed="show" @click="show = !show">
          <component :is="show ? EyeOff : Eye" class="size-[18px]" :stroke-width="1.5" />
        </button>
      </div>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button class="btn-primary h-11 mt-1" :disabled="busy">{{ t(busy ? 'Signing in' : 'Sign in') }}</button>
  </form>
</template>
