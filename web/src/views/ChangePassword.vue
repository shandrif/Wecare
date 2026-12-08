<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, homeFor, loadSession, session } from '../api'

const router = useRouter()
const current = ref('')
const next = ref('')
const error = ref('')
const forced = Boolean(session.user?.must_change_password)

async function submit() {
  error.value = ''
  try {
    await api('POST', '/auth/change-password', { current: current.value, next: next.value })
    await loadSession()
    router.push(homeFor(session.user!.role))
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>

<template>
  <div class="max-w-[420px]">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">Change password</h1>
    <p v-if="forced" class="mt-2 text-ink-2">Your account has a temporary password. Choose your own to continue.</p>
    <form class="mt-8 flex flex-col gap-4" @submit.prevent="submit">
      <div>
        <label class="label" for="cur">Current password</label>
        <input id="cur" v-model="current" class="input" type="password" autocomplete="current-password" required />
      </div>
      <div>
        <label class="label" for="new">New password</label>
        <input id="new" v-model="next" class="input" type="password" autocomplete="new-password" required />
        <p class="mt-1.5 text-[12px] text-ink-3">At least 10 characters with letters and numbers</p>
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn-primary self-start">Save password</button>
    </form>
  </div>
</template>
