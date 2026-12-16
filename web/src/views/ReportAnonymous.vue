<script setup lang="ts">
import { t } from '../i18n'
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Lock } from 'lucide-vue-next'
import { api } from '../api'
import { uploadAll } from '../upload'
import ComplaintForm, { type ComplaintPayload } from '../components/ComplaintForm.vue'
import PublicFrame from '../components/PublicFrame.vue'
import ReceiptSlip from '../components/ReceiptSlip.vue'

const busy = ref(false)
const error = ref('')
const receipt = ref<{ id: string } | null>(null)
const failedUploads = ref<string[]>([])

async function submit(payload: ComplaintPayload, files: File[]) {
  error.value = ''
  busy.value = true
  try {
    const r = await api<{ id: string }>('POST', '/complaints/anonymous', payload)
    if (files.length) {
      await api('POST', '/track/login', { id: r.id, employee_no: payload.employee_no })
      failedUploads.value = await uploadAll('/track/attachments', files)
      await api('POST', '/track/logout')
    }
    receipt.value = r
    window.scrollTo({ top: 0 })
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <PublicFrame>
    <div class="px-6 md:px-8 py-10 md:py-14 max-w-[1100px] mx-auto">
      <div v-if="receipt" class="max-w-[520px] mx-auto rise">
        <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Your complaint was received') }}</h1>
        <p class="mt-2 text-ink-2 leading-[22px]">{{ t('Write down the reference or take a screenshot. You need it with your employee ID to follow this complaint.') }}</p>
        <div class="mt-6"><ReceiptSlip :id="receipt.id" /></div>
        <div v-if="failedUploads.length" class="mt-4 p-3 rounded-[8px] bg-raised text-[13px]">
          <div class="font-medium">{{ t('Some files were not attached') }}</div>
          <div v-for="f in failedUploads" :key="f" class="text-ink-2">{{ f }}</div>
          <div class="text-ink-2 mt-1">{{ t('You can add them from the Track page.') }}</div>
        </div>
        <div class="mt-6 flex gap-3">
          <RouterLink to="/track" class="btn-primary">{{ t('Go to Track') }}</RouterLink>
          <RouterLink to="/" class="btn-quiet">{{ t('Done') }}</RouterLink>
        </div>
      </div>

      <div v-else class="grid md:grid-cols-[minmax(0,1fr)_300px] gap-10 md:gap-16">
        <div class="rise">
          <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Report without an account') }}</h1>
          <p class="mt-2 text-ink-2">{{ t('No sign-in needed. You get a reference number to follow your complaint.') }}</p>
          <div class="mt-8"><ComplaintForm :busy="busy" :error="error" @submit="submit" /></div>
        </div>
        <aside class="md:pt-14">
          <div class="card p-5 md:sticky md:top-8">
            <Lock :size="18" :stroke-width="1.5" class="text-accent" />
            <h2 class="mt-3 text-[15px] font-medium">{{ t('Who sees your details') }}</h2>
            <ul class="mt-3 flex flex-col gap-2.5 text-[13px] leading-[19px] text-ink-2">
              <li>{{ t('Only the team handling your complaint sees your name and employee ID') }}</li>
              <li>{{ t('Your store, area manager and regional manager never see who filed') }}</li>
              <li>{{ t('Each time someone opens your complaint it is recorded') }}</li>
              <li>{{ t('You can send it straight to a senior leader instead of HR') }}</li>
              <li>{{ t('Your store is used to show HR where problems come from') }}</li>
              <li>{{ t('Keep your reference private. With your employee ID it opens the replies') }}</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  </PublicFrame>
</template>
