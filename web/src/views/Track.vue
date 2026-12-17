<script setup lang="ts">
import { t } from '../i18n'
import { onMounted, ref } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import { api } from '../api'
import PublicFrame from '../components/PublicFrame.vue'
import ReporterCase from '../components/ReporterCase.vue'
import StorePicker from '../components/StorePicker.vue'

const signedIn = ref<boolean | null>(null)
const id = ref('')
const storeId = ref<number | ''>('')
const stores = ref<{ id: number; code: string; name: string; name_ar: string | null; city: string }[]>([])
const error = ref('')
const busy = ref(false)

onMounted(async () => {
  try { await api('GET', '/track'); signedIn.value = true } catch { signedIn.value = false }
  stores.value = (await api<{ stores: typeof stores.value }>('GET', '/meta')).stores
})

async function submit() {
  error.value = ''
  busy.value = true
  try {
    await api('POST', '/track/login', { id: id.value.trim(), store_id: Number(storeId.value) })
    signedIn.value = true
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}

async function leave() {
  await api('POST', '/track/logout')
  signedIn.value = false
  id.value = ''
}
</script>

<template>
  <PublicFrame>
    <div class="px-6 md:px-8 py-10 md:py-14 max-w-[1200px] mx-auto">
      <template v-if="signedIn">
        <div class="flex justify-end mb-4"><button class="btn-quiet h-8" @click="leave">{{ t('Sign out of this report') }}</button></div>
        <ReporterCase base="/track" />
      </template>
      <div v-else-if="signedIn === false" class="flex justify-center py-6 md:py-10">
        <form class="w-full max-w-[400px] rise" @submit.prevent="submit">
          <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Track my complaint') }}</h1>
          <p class="mt-2 text-ink-2">{{ t('Enter your complaint number and the branch you chose when you filed it') }}</p>
          <div class="mt-8 flex flex-col gap-4">
            <div>
              <label class="label" for="ref">{{ t('Complaint number') }}</label>
              <input id="ref" v-model="id" class="input h-11 font-mono uppercase tracking-[0.04em]" placeholder="WC-XXXXXXXX" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" required />
            </div>
            <div>
              <label class="label" for="store">{{ t('Branch') }}</label>
              <StorePicker id="store" v-model="storeId" :stores="stores" />
            </div>
            <p v-if="error" class="error" role="alert">{{ error }}</p>
            <button class="btn-primary h-11 mt-1" :disabled="busy">{{ t('Open my complaint') }}</button>
          </div>
          <div class="mt-6 flex gap-3 rounded-[12px] border border-line-strong bg-card px-4 py-3.5">
            <TriangleAlert :size="18" :stroke-width="1.75" class="shrink-0 mt-0.5 text-ink" />
            <p class="text-[13px] leading-[19px] text-ink-2"><strong class="font-bold text-ink">{{ t('Keep your complaint number with you at all times.') }}</strong> {{ t('It is on the receipt you got when you filed. We cannot look it up for you.') }}</p>
          </div>
          <p class="mt-6 text-[13px] text-ink-3">{{ t('Filed under your name? Find it under My complaints after you sign in.') }}</p>
        </form>
      </div>
    </div>
  </PublicFrame>
</template>
