<!-- What the person who filed the complaint sees: status, timeline, messages, evidence. Never risk or analysis. -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, Paperclip } from 'lucide-vue-next'
import { SENDER_LABEL, STATUS_LABEL, api, fmtDate, fmtDateTime, fmtSize, leaderList } from '../api'
import { uploadAll } from '../upload'
import { pick, t, ts } from '../i18n'
import StatusPill from './StatusPill.vue'

const props = defineProps<{ base: string }>() // '/track' or '/my/WC-...'
const data = ref<any>(null)
const error = ref('')
const reply = ref('')
const sending = ref(false)
const uploadNote = ref('')
const reopenReason = ref('')
const showReopen = ref(false)

async function load() {
  try {
    data.value = await api('GET', props.base)
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function send() {
  sending.value = true
  try {
    await api('POST', `${props.base}/messages`, { body: reply.value })
    reply.value = ''
    await load()
  } finally {
    sending.value = false
  }
}

async function upload(e: Event) {
  const input = e.target as HTMLInputElement
  const failed = await uploadAll(`${props.base}/attachments`, Array.from(input.files ?? []))
  input.value = ''
  uploadNote.value = failed.join('. ')
  await load()
}

async function reopen() {
  await api('POST', `${props.base}/reopen`, { reason: reopenReason.value })
  showReopen.value = false
  await load()
}

async function confirm() {
  await api('POST', `${props.base}/confirm`)
  await load()
}

// What the employee sees of the process, without internal steps
// The closing note the team wrote for the employee
const outcome = computed(() => {
  if (!data.value || !['resolved', 'closed'].includes(data.value.status)) return null
  return [...data.value.events].reverse().find((e: any) => e.status === 'resolved' && e.note && e.note !== 'Resolved')?.note ?? null
})
const STEPS = ['Received', 'Being looked into', 'Outcome', 'Closed']
const step = computed(() => {
  const s = data.value?.status
  if (s === 'closed') return 3
  if (s === 'resolved') return 2
  if (s === 'submitted' || s === 'reopened') return 0
  return 1
})

onMounted(load)
defineExpose({ load })
</script>

<template>
  <p v-if="error" class="error">{{ error }}</p>
  <div v-else-if="data" class="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-8 rise">
    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-3">
        <bdi class="docket text-ink-2">{{ data.id }}</bdi>
        <StatusPill :status="data.status" />
      </div>
      <h1 class="mt-3 text-[28px] leading-[34px] font-medium tracking-[-0.01em]" dir="auto">{{ data.title }}</h1>
      <div class="mt-2 text-[13px] text-ink-3">
        {{ pick(data.category_name, data.category_name_ar) }}<template v-if="data.store_code"> · {{ pick(data.store_name, data.store_name_ar) }} <bdi>{{ data.store_code }}</bdi></template><template v-if="data.department_name"> · {{ pick(data.department_name, data.department_name_ar) }}</template> · {{ t('Filed {date}', { date: fmtDate(data.created_at) }) }}
      </div>
      <p v-if="data.sent_to?.length" class="mt-3 inline-flex items-center gap-2 rounded-[8px] bg-accent-soft px-3 py-1.5 text-[13px] text-accent-ink">
        {{ t('Sent directly to {leader}', { leader: leaderList(data.sent_to, t) }) }}
      </p>
      <ol class="mt-5 grid grid-cols-4 gap-2" :aria-label="t('Progress')">
        <li v-for="(label, i) in STEPS" :key="label" :aria-current="i === step ? 'step' : undefined">
          <div class="h-1 rounded-full" :class="i <= step ? 'bg-accent' : 'bg-line-strong'" />
          <div class="mt-1.5 text-[12px]" :class="i === step ? 'text-ink font-medium' : 'text-ink-3'">{{ t(label) }}</div>
        </li>
      </ol>
      <!-- The answer first: what was done, and confirm or reopen -->
      <section v-if="outcome || data.status === 'resolved'" class="mt-6 card p-5 border-2 border-accent">
        <h2 class="text-[13px] text-ink-3">{{ t('Outcome') }}</h2>
        <p v-if="outcome" class="mt-1.5 whitespace-pre-wrap leading-[23px] text-[15px]" dir="auto">{{ outcome }}</p>
        <template v-if="data.status === 'resolved'">
          <h3 class="mt-5 text-[14px] font-medium">{{ t('Is the problem solved?') }}</h3>
          <div class="mt-2 flex flex-wrap gap-2">
            <button class="btn-primary" @click="confirm">{{ t('Yes, it is solved') }}</button>
            <button v-if="!showReopen" class="btn-secondary" @click="showReopen = true">{{ t('No, reopen it') }}</button>
          </div>
          <form v-if="showReopen" class="mt-3 flex flex-col gap-2" @submit.prevent="reopen">
            <textarea v-model="reopenReason" class="textarea min-h-[72px]" :placeholder="t('What is still wrong')" required minlength="5" />
            <button class="btn-primary self-start">{{ t('Reopen') }}</button>
          </form>
          <p v-if="data.dispute_until" class="mt-3 text-[12px] text-ink-3">{{ t('If you do nothing, it closes on {date}', { date: fmtDate(data.dispute_until) }) }}</p>
        </template>
      </section>
      <p class="mt-6 whitespace-pre-wrap leading-[22px] text-ink-2" dir="auto">{{ data.description }}</p>

      <section class="mt-10">
        <h2 class="text-[15px] font-medium">{{ t('Messages') }}</h2>
        <div class="mt-4 flex flex-col gap-3">
          <p v-if="!data.messages.length" class="text-[13px] text-ink-3">{{ t(data.sent_to?.length ? 'No messages yet. The team handling your complaint will write here if they have questions.' : 'No messages yet. HR will write here if they have questions.') }}</p>
          <div v-for="m in data.messages" :key="m.id" class="max-w-[85%] rounded-[12px] px-4 py-3"
            :class="m.sender_role === 'reporter' ? 'self-end bg-accent-soft' : 'self-start bg-card border border-line'">
            <div class="flex items-center gap-2 text-[12px]">
              <span class="font-medium">{{ t(m.sender_role === 'reporter' ? 'You' : SENDER_LABEL[m.sender_role]) }}</span>
              <span class="meta">{{ fmtDateTime(m.created_at) }}</span>
            </div>
            <p class="mt-1 whitespace-pre-wrap leading-[21px]" dir="auto">{{ m.body }}</p>
          </div>
        </div>
        <form v-if="data.status !== 'closed'" class="mt-4 flex flex-col gap-2" @submit.prevent="send">
          <label class="sr-only" for="reply">{{ t('Reply') }}</label>
          <textarea id="reply" v-model="reply" class="textarea min-h-[88px]" :placeholder="t(data.sent_to?.length ? 'Write a message' : 'Write to HR')" required maxlength="4000" />
          <button class="btn-primary self-end" :disabled="sending || !reply.trim()">{{ t('Send') }}</button>
        </form>
      </section>
    </div>

    <aside class="flex flex-col gap-4">
      <div class="card p-5">
        <h2 class="text-[14px] font-medium">{{ t('Timeline') }}</h2>
        <ol class="mt-4 relative border-s border-line ms-1">
          <li v-for="(e, i) in data.events" :key="i" class="ps-4 pb-4 last:pb-0 relative">
            <span class="absolute -start-[4px] top-[6px] size-[7px] rounded-full" :class="i === data.events.length - 1 ? 'bg-accent' : 'bg-ink-3'" />
            <div class="text-[13px] font-medium">{{ e.status ? t(STATUS_LABEL[e.status]) : ts(e.note) }}</div>
            <div v-if="e.status && e.note && e.note !== STATUS_LABEL[e.status]" class="text-[13px] text-ink-2">{{ ts(e.note) }}</div>
            <div class="meta mt-0.5">{{ fmtDateTime(e.created_at) }}</div>
          </li>
        </ol>
      </div>

      <div class="card p-5">
        <h2 class="text-[14px] font-medium">{{ t('Attachments') }}</h2>
        <div class="mt-3 flex flex-col gap-1">
          <p v-if="!data.attachments.length" class="text-[13px] text-ink-3">{{ t('No files yet') }}</p>
          <a v-for="f in data.attachments" :key="f.id" :href="`/api${base}/attachments/${f.id}`"
            class="h-9 px-2 -mx-2 rounded-[8px] flex items-center gap-2 text-[13px] hover:bg-raised transition-colors">
            <Paperclip :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0" />
            <bdi class="truncate">{{ f.filename }}</bdi>
            <span class="meta ms-auto">{{ fmtSize(f.size) }}</span>
            <Download :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0" />
          </a>
        </div>
        <label v-if="data.status !== 'closed'" class="btn-secondary mt-3 cursor-pointer">
          {{ t('Add files') }}
          <input type="file" class="sr-only" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4" multiple @change="upload" />
        </label>
        <p v-if="uploadNote" class="error mt-2">{{ uploadNote }}</p>
      </div>
    </aside>
  </div>
</template>
