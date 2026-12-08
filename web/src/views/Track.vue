<script setup lang="ts">
import { t } from '../i18n'
import { onMounted, ref } from 'vue'
import { api } from '../api'
import PublicFrame from '../components/PublicFrame.vue'
import ReporterCase from '../components/ReporterCase.vue'

const signedIn = ref<boolean | null>(null)
const id = ref('')
const pin = ref('')
const error = ref('')

onMounted(async () => {
  try { await api('GET', '/track'); signedIn.value = true } catch { signedIn.value = false }
})

async function submit() {
  error.value = ''
  try {
    await api('POST', '/track/login', { id: id.value.trim(), pin: pin.value })
    signedIn.value = true
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function leave() {
  await api('POST', '/track/logout')
  signedIn.value = false
  pin.value = ''
}
</script>

<template>
  <PublicFrame>
    <div class="px-6 md:px-8 py-10 md:py-14 max-w-[1200px] mx-auto">
      <template v-if="signedIn">
        <div class="flex justify-end mb-4"><button class="btn-quiet h-8" @click="leave">{{ t('Lock this report') }}</button></div>
        <ReporterCase base="/track" />
      </template>
      <div v-else-if="signedIn === false" class="flex justify-center py-6 md:py-10">
        <form class="w-full max-w-[380px] rise" @submit.prevent="submit">
          <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Track an anonymous report') }}</h1>
          <p class="mt-2 text-ink-2">{{ t('Enter the reference and PIN from your receipt') }}</p>
          <div class="mt-8 flex flex-col gap-4">
            <div>
              <label class="label" for="ref">{{ t('Complaint reference') }}</label>
              <input id="ref" v-model="id" class="input h-10 font-mono uppercase tracking-[0.04em]" placeholder="WC-XXXXXXXX" dir="ltr" autocomplete="off" required />
            </div>
            <div>
              <label class="label" for="pin">{{ t('Tracking PIN') }}</label>
              <input id="pin" v-model="pin" class="input h-10 font-mono tracking-[0.12em]" inputmode="numeric" dir="ltr" autocomplete="off" type="password" required />
            </div>
            <p v-if="error" class="error" role="alert">{{ error }}</p>
            <button class="btn-primary h-10 mt-2">{{ t('Open report') }}</button>
          </div>
          <p class="mt-6 text-[13px] text-ink-3">{{ t('Filed under your name? Find it under My complaints after you sign in.') }}</p>
        </form>
      </div>
    </div>
  </PublicFrame>
</template>
