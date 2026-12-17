<script setup lang="ts">
// Public page: an employee tells us what they like about ½M. No account, name optional.
import { onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Heart } from 'lucide-vue-next'
import { api } from '../api'
import { t } from '../i18n'
import PublicFrame from '../components/PublicFrame.vue'
import StorePicker from '../components/StorePicker.vue'
import { FEEDBACK_TOPIC } from '../feedback'

const stores = ref<any[]>([])
const form = reactive({ topic: '', message: '', store_id: '' as number | '', name: '' })
const busy = ref(false)
const error = ref('')
const sent = ref(false)
onMounted(async () => { stores.value = (await api('GET', '/meta')).stores })

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await api('POST', '/feedback', { ...form, store_id: form.store_id || null })
    sent.value = true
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
    <div class="px-6 md:px-8 py-10 md:py-14 max-w-[640px] mx-auto rise">
      <template v-if="sent">
        <Heart :size="24" :stroke-width="1.5" class="text-accent-ink" />
        <h1 class="mt-3 text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Thank you for sharing') }}</h1>
        <p class="mt-2 text-ink-2 leading-[22px]">{{ t('Your message goes to HR and senior leadership. Knowing what works helps us keep it that way.') }}</p>
        <div class="mt-6 flex gap-3">
          <button class="btn-secondary" @click="sent = false; form.message = ''">{{ t('Share something else') }}</button>
          <RouterLink to="/" class="btn-quiet">{{ t('Done') }}</RouterLink>
        </div>
      </template>
      <template v-else>
        <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Have some positive feedback?') }}</h1>
        <p class="mt-2 text-ink-2 leading-[22px]">{{ t('A manager who helped you, a great team, something that made your day. Your name is optional.') }}</p>
        <form class="mt-8 flex flex-col gap-5" @submit.prevent="submit">
          <div>
            <span class="label">{{ t('What is it about') }}</span>
            <div class="mt-1.5 flex flex-wrap gap-2" role="radiogroup" :aria-label="t('What is it about')">
              <label v-for="(label, k) in FEEDBACK_TOPIC" :key="k" class="h-9 px-3.5 inline-flex items-center rounded-[10px] border cursor-pointer text-[14px] transition-colors"
                :class="form.topic === k ? 'border-accent bg-accent-soft text-accent-ink font-medium' : 'border-line-strong hover:bg-raised'">
                <input v-model="form.topic" type="radio" :value="k" class="sr-only" />{{ t(label) }}
              </label>
            </div>
          </div>
          <div>
            <label class="label" for="msg">{{ t('Tell us more') }}</label>
            <textarea id="msg" v-model="form.message" class="textarea min-h-[150px]" maxlength="2000" minlength="5" required dir="auto"
              :placeholder="t('For example: My supervisor always makes time to train new staff')" />
          </div>
          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="label" for="store">{{ t('Your store') }} <span class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
              <StorePicker id="store" v-model="form.store_id" :stores="stores" />
            </div>
            <div>
              <label class="label" for="nm">{{ t('Your name') }} <span class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
              <input id="nm" v-model="form.name" class="input" maxlength="120" autocomplete="name" />
            </div>
          </div>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button class="btn-primary h-10 self-start px-5" :disabled="busy">{{ t(busy ? 'Sending' : 'Send') }}</button>
        </form>
      </template>
    </div>
  </PublicFrame>
</template>
