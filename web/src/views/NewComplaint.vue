<script setup lang="ts">
import { t } from '../i18n'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import { uploadAll } from '../upload'
import ComplaintForm, { type ComplaintPayload } from '../components/ComplaintForm.vue'

const router = useRouter()
const busy = ref(false)
const error = ref('')

async function submit(payload: ComplaintPayload, files: File[]) {
  error.value = ''
  busy.value = true
  try {
    const r = await api<{ id: string }>('POST', '/my', payload)
    if (files.length) await uploadAll(`/my/${r.id}/attachments`, files)
    router.push(`/my/${r.id}`)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="max-w-[720px]">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('New complaint') }}</h1>
    <p class="mt-1 text-ink-2">{{ t('HR reviews every complaint. You can follow it and reply here.') }}</p>
    <div class="mt-8"><ComplaintForm :busy="busy" :error="error" @submit="submit" /></div>
  </div>
</template>
