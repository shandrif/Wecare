<script setup lang="ts">
import { t } from '../i18n'
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '../api'
import { uploadAll } from '../upload'
import ComplaintForm from '../components/ComplaintForm.vue'
import ReceiptSlip from '../components/ReceiptSlip.vue'

const router = useRouter()
const busy = ref(false)
const error = ref('')
const receipt = ref<{ id: string; pin: string } | null>(null)
const failed = ref<string[]>([])

async function submit(payload: { anonymous: boolean }, files: File[]) {
  error.value = ''
  busy.value = true
  try {
    const r = await api<{ id: string; pin?: string }>('POST', '/my', payload)
    if (r.pin) {
      if (files.length) {
        await api('POST', '/track/login', { id: r.id, pin: r.pin })
        failed.value = await uploadAll('/track/attachments', files)
        await api('POST', '/track/logout')
      }
      receipt.value = { id: r.id, pin: r.pin }
    } else {
      if (files.length) await uploadAll(`/my/${r.id}/attachments`, files)
      router.push(`/my/${r.id}`)
    }
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="receipt" class="max-w-[520px] rise">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Your anonymous complaint was received') }}</h1>
    <p class="mt-2 text-ink-2 leading-[22px]">{{ t('It is not linked to your account, so it will not appear in My complaints. Keep this reference and PIN to follow it on the Track page.') }}</p>
    <div class="mt-6"><ReceiptSlip :id="receipt.id" :pin="receipt.pin" /></div>
    <p v-if="failed.length" class="error mt-3">{{ t('Not attached: {files}', { files: failed.join('. ') }) }}</p>
    <div class="mt-6 flex gap-3">
      <RouterLink to="/track" class="btn-primary">{{ t('Go to Track') }}</RouterLink>
      <RouterLink to="/my" class="btn-quiet">{{ t('Done') }}</RouterLink>
    </div>
  </div>
  <div v-else class="max-w-[720px]">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('New complaint') }}</h1>
    <p class="mt-1 text-ink-2">{{ t('HR reviews every complaint. You can follow it and reply here.') }}</p>
    <div class="mt-8"><ComplaintForm allow-anonymous-toggle :busy="busy" :error="error" @submit="submit" /></div>
  </div>
</template>
