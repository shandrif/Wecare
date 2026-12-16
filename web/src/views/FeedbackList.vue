<script setup lang="ts">
// What employees like about ½M, for HR, Compliance, admins and leadership
import { computed, onMounted, ref } from 'vue'
import { Heart } from 'lucide-vue-next'
import { api, fmtDate } from '../api'
import { pick, t } from '../i18n'
import { FEEDBACK_TOPIC } from '../feedback'

const data = ref<{ feedback: any[]; topics: { topic: string; n: number }[] } | null>(null)
const topic = ref('')
onMounted(async () => { data.value = await api('GET', '/feedback') })
const rows = computed(() => (data.value?.feedback ?? []).filter((f) => !topic.value || f.topic === topic.value))
</script>

<template>
  <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Positive feedback') }}</h1>
  <p class="mt-1 text-ink-2">{{ t('What employees like about ½M') }}</p>

  <div v-if="data?.topics.length" class="mt-6 flex flex-wrap gap-2">
    <button class="h-8 px-3 rounded-[8px] border text-[13px]" :class="!topic ? 'border-accent bg-accent-soft text-accent-ink font-medium' : 'border-line-strong'" @click="topic = ''">
      {{ t('All') }} <span class="meta">{{ data.feedback.length }}</span>
    </button>
    <button v-for="x in data.topics" :key="x.topic" class="h-8 px-3 rounded-[8px] border text-[13px]"
      :class="topic === x.topic ? 'border-accent bg-accent-soft text-accent-ink font-medium' : 'border-line-strong'" @click="topic = x.topic">
      {{ t(FEEDBACK_TOPIC[x.topic] ?? 'Something else') }} <span class="meta">{{ x.n }}</span>
    </button>
  </div>

  <div v-if="data && !data.feedback.length" class="card mt-8 px-6 py-12 text-center">
    <Heart :size="20" :stroke-width="1.5" class="mx-auto text-ink-3" />
    <p class="mt-3 text-[15px] font-medium">{{ t('No feedback yet') }}</p>
    <p class="mt-1 text-ink-2">{{ t('Employees can share what they like from the home page') }}</p>
  </div>
  <ul v-else-if="data" class="mt-6 grid md:grid-cols-2 gap-3">
    <li v-for="f in rows" :key="f.id" class="card p-5">
      <div class="text-[12px] text-accent-ink font-medium">{{ t(FEEDBACK_TOPIC[f.topic] ?? 'Something else') }}</div>
      <p class="mt-2 whitespace-pre-wrap leading-[23px] text-[15px]" dir="auto">{{ f.message }}</p>
      <div class="mt-3 text-[12px] text-ink-3">
        <bdi>{{ f.name ?? t('Name not given') }}</bdi><template v-if="f.store_code"> · {{ pick(f.store_name, f.store_name_ar) }} <bdi>{{ f.store_code }}</bdi></template> · {{ fmtDate(f.created_at) }}
      </div>
    </li>
  </ul>
</template>
