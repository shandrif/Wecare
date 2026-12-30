<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, FileText, Lock, LockKeyhole, Paperclip, UserPlus, UsersRound, X } from 'lucide-vue-next'
import { api, fmtSize, session } from '../api'
import { t } from '../i18n'
import FloatingCard from './inspira/FloatingCard.vue'
import StorePicker from './StorePicker.vue'
import { DIRECT_TOPICS, topicButtons, topicName } from './topics'

defineProps<{ busy?: boolean; error?: string }>()
export interface ComplaintPayload {
  reporter_name: string; employee_no: string; phone: string; store_id: number
  title: string; description: string; category: string
  people: { name: string; role: string }[]
  leaders: number[]
}
const emit = defineEmits<{ submit: [payload: ComplaintPayload, files: File[]] }>()

const meta = ref<{ categories: { slug: string; name: string; name_ar: string | null }[]; departments: { id: number; name: string; name_ar: string | null }[]
  stores: { id: number; code: string; name: string; name_ar: string | null; city: string }[]
  leaders: { id: number; name: string; title: string | null }[] }>({ categories: [], departments: [], stores: [], leaders: [] })
// Step 1: a complaint (goes to HR) or a message to one, several or all senior leaders
const step = ref<'route' | 'form'>('route')
const route = ref<'hr' | 'leader'>('hr')
const isDirect = (slug: string) => DIRECT_TOPICS.includes(slug)
const topics = computed(() => topicButtons(meta.value.categories))
const directTopics = computed(() => topics.value.filter((c) => isDirect(c.slug)))
const otherTopics = computed(() => topics.value.filter((c) => !isDirect(c.slug)))
const toLeaders = computed(() => route.value === 'leader')
const leaderList = ref<HTMLElement | null>(null)
const heading = ref<HTMLElement | null>(null)
const chosen = ref<number[]>([])
const allChosen = computed(() => meta.value.leaders.length > 0 && chosen.value.length === meta.value.leaders.length)
function toggleAll() { chosen.value = allChosen.value ? [] : meta.value.leaders.map((l) => l.id) }
const leaderLabel = (l: { name: string; title: string | null }) => (l.title && l.title !== l.name ? `${t(l.title)} · ${l.name}` : l.title ? t(l.title) : l.name)
const leaderError = ref('')
/** Each choice opens its own form. A topic button opens the complaint form with that topic chosen */
async function choose(v: 'hr' | 'leader', topic?: string) {
  if (topic) form.category = topic
  else if (v === 'hr' && isDirect(form.category)) form.category = ''
  route.value = v
  step.value = 'form'
  await nextTick()
  heading.value?.focus({ preventScroll: true })
  window.scrollTo({ top: 0 })
}
const form = reactive({
  reporter_name: session.user?.name ?? '', employee_no: '', store_id: '' as number | '',
  title: '', description: '', category: '', phone: '',
})
// Theft or sexual harassment picked inside the complaint form: it becomes a classified message, keeping what was typed
watch(() => form.category, (c) => { if (isDirect(c) && !toLeaders.value && meta.value.leaders.length) choose('leader', c) })
const people = ref<{ name: string; role: string }[]>([])
const files = ref<File[]>([])
const fileError = ref('')
const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.mp4'

onMounted(async () => {
  meta.value = await api('GET', '/meta')
  // Nobody to choose between: go straight to the form
  if (!meta.value.leaders.length) step.value = 'form'
})

function addFiles(e: Event) {
  fileError.value = ''
  const input = e.target as HTMLInputElement
  for (const f of Array.from(input.files ?? [])) {
    if (f.size > 25 * 1024 * 1024) fileError.value = t('{name} is larger than 25 MB', { name: f.name })
    else if (files.value.length < 5) files.value.push(f)
  }
  input.value = ''
}

const descriptionCount = computed(() => form.description.trim().length)

function submit() {
  // Without a leader the server would send it to HR, so never let that through
  leaderError.value = toLeaders.value && !chosen.value.length ? t('Choose at least one leader') : ''
  if (leaderError.value) return leaderList.value?.scrollIntoView({ block: 'center' })
  emit('submit', {
    reporter_name: form.reporter_name.trim(), employee_no: form.employee_no.trim(), phone: form.phone.trim(), store_id: Number(form.store_id),
    title: form.title, description: form.description, category: form.category,
    people: people.value.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), role: p.role.trim() })),
    leaders: toLeaders.value ? [...chosen.value] : [],
  }, files.value)
}
</script>

<template>
  <!-- Step 1: what to send -->
  <div v-if="step === 'route'">
    <FloatingCard>
      <button type="button" class="route-card" @click="choose('hr')">
        <FileText :size="26" :stroke-width="1.5" class="shrink-0 text-accent-ink" />
        <span class="flex-1">{{ t('File a complaint') }}</span>
        <ArrowRight :size="16" :stroke-width="1.5" class="shrink-0 text-ink-3 rtl:rotate-180" />
      </button>
    </FloatingCard>
    <section v-if="directTopics.length" class="mt-10 md:mt-12" aria-labelledby="direct">
      <h2 id="direct" class="text-[20px] leading-[28px] font-medium">{{ t('Report') }}</h2>
      <ul class="mt-4 grid sm:grid-cols-2 gap-2.5">
        <li v-for="c in directTopics" :key="c.slug">
          <button type="button" class="group w-full h-14 rounded-[14px] bg-[#184c40] text-white px-5 flex items-center gap-3 text-[15px] font-medium text-start cursor-pointer transition-colors hover:bg-accent active:scale-[0.98]" @click="choose('leader', c.slug)">
            <component :is="c.icon" :size="20" :stroke-width="1.5" class="shrink-0" /><span class="flex-1">{{ topicName(c) }}</span>
            <ArrowRight :size="16" :stroke-width="1.5" class="shrink-0 opacity-70 rtl:rotate-180" />
          </button>
        </li>
      </ul>
    </section>
    <section v-if="otherTopics.length" class="mt-10 md:mt-12" aria-labelledby="topics">
      <h2 id="topics" class="text-[20px] leading-[28px] font-medium">{{ t('What can you report?') }}</h2>
      <ul class="mt-4 flex flex-wrap gap-2.5">
        <li v-for="c in otherTopics" :key="c.slug">
          <button type="button" class="group h-11 rounded-full border border-line-strong bg-card ps-3.5 pe-4.5 flex items-center gap-2.5 text-[14px] font-medium cursor-pointer transition-colors hover:border-accent hover:bg-accent hover:text-white active:scale-[0.98]" @click="choose('hr', c.slug)">
            <component :is="c.icon" :size="18" :stroke-width="1.5" class="shrink-0 text-accent-ink transition-colors group-hover:text-white" />{{ topicName(c) }}
          </button>
        </li>
      </ul>
    </section>
    <FloatingCard class="mt-10 md:mt-12">
      <button type="button" class="route-card" @click="choose('leader')">
        <LockKeyhole :size="26" :stroke-width="1.5" class="shrink-0 text-accent-ink" />
        <span class="flex-1">{{ t('Classified message to senior leadership') }}</span>
        <ArrowRight :size="16" :stroke-width="1.5" class="shrink-0 text-ink-3 rtl:rotate-180" />
      </button>
    </FloatingCard>
  </div>

  <form v-else class="flex flex-col gap-5" @submit.prevent="submit">
    <button v-if="meta.leaders.length" type="button" class="btn-quiet h-8 px-2 -ms-2 -mb-2 self-start" @click="step = 'route'">
      <ArrowLeft :size="16" :stroke-width="1.5" class="rtl:rotate-180" />{{ t('Back') }}
    </button>
    <h2 ref="heading" tabindex="-1" class="text-[18px] leading-[26px] font-medium outline-none">{{ t(toLeaders ? 'Classified message to senior leadership' : 'File a complaint') }}</h2>
    <fieldset v-if="toLeaders" ref="leaderList" class="rounded-[12px] border border-line-strong p-4 sm:p-5">
      <legend class="px-1 text-[14px] font-medium">{{ t('Send it to') }}</legend>
      <p class="text-[13px] text-ink-2">{{ t('Tick one, several or all leaders. Each one you tick can see your complaint, and the CHRO sees it before it is closed.') }}</p>
      <div class="mt-3 flex flex-col gap-2">
        <label class="h-11 px-3 rounded-[10px] border border-line-strong flex items-center gap-3 cursor-pointer hover:bg-raised">
          <input type="checkbox" class="size-4 accent-[#267c68]" :checked="allChosen" @change="toggleAll" />
          <UsersRound :size="16" :stroke-width="1.5" class="text-ink-3" />
          <span class="text-[14px] font-medium">{{ t('All leaders') }}</span>
        </label>
        <label v-for="l in meta.leaders" :key="l.id" class="h-11 px-3 rounded-[10px] border flex items-center gap-3 cursor-pointer transition-colors"
          :class="chosen.includes(l.id) ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-raised'">
          <input v-model="chosen" type="checkbox" :value="l.id" class="size-4 accent-[#267c68]" />
          <span class="text-[14px]">{{ leaderLabel(l) }}</span>
        </label>
      </div>
      <p v-if="leaderError && !chosen.length" class="error mt-3" role="alert">{{ leaderError }}</p>
    </fieldset>
    <fieldset class="rounded-[12px] border border-line-strong p-4 sm:p-5">
      <legend class="px-1 text-[14px] font-medium">{{ t('About you') }}</legend>
      <div class="grid sm:grid-cols-2 gap-4 md:gap-6">
        <div class="sm:col-span-2">
          <label class="label" for="store">{{ t('Your branch') }}</label>
          <StorePicker id="store" v-model="form.store_id" :stores="meta.stores" />
          <p class="mt-1 text-[12px] text-ink-3">{{ t('You need your branch, employee ID and complaint number to follow your complaint.') }}</p>
        </div>
        <div>
          <label class="label" for="reporter_name">{{ t('Full name') }} <span v-if="!toLeaders" class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
          <input id="reporter_name" v-model="form.reporter_name" class="input" maxlength="120" autocomplete="name" :required="toLeaders" />
        </div>
        <div>
          <label class="label" for="employee_no">{{ t('Employee ID') }}</label>
          <input id="employee_no" v-model="form.employee_no" class="input font-mono" dir="ltr" maxlength="40" autocomplete="off" pattern="[A-Za-z0-9\-]+" required />
        </div>
        <div>
          <label class="label" for="phone">{{ t('Mobile number') }} <span v-if="!toLeaders" class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
          <input id="phone" v-model="form.phone" type="tel" class="input font-mono" dir="ltr" maxlength="20" autocomplete="tel" inputmode="tel"
            pattern="\+?[0-9 ()\-]{7,20}" placeholder="05X XXX XXXX" :required="toLeaders" />
          <p v-if="!toLeaders" class="mt-1 text-[12px] text-ink-3">{{ t('So HR can call you about it') }}</p>
        </div>
      </div>
      <p v-if="!toLeaders" class="mt-3 text-[12px] leading-[18px] text-ink-3">{{ t('Your name and mobile number are optional. Without them we can only reply inside the complaint, so check it with your complaint number, employee ID and branch.') }}</p>
      <div class="mt-4 flex items-start gap-2.5 rounded-[8px] bg-accent-soft px-3 py-2.5 text-[13px] leading-[19px] text-accent-ink">
        <Lock :size="16" :stroke-width="1.5" class="shrink-0 mt-0.5" />
        <p>{{ t('Your name, employee ID, mobile number and store are kept confidential. Only the team handling your complaint can see them, so they can contact you and resolve it. They are never shared with your store, your area manager or your regional manager.') }}</p>
      </div>
    </fieldset>


    <div>
      <label class="label" for="title">{{ t('Short title') }}</label>
      <input id="title" v-model="form.title" class="input" maxlength="160" :placeholder="t('For example: Salary paid late since September')" required />
    </div>
    <div>
      <label class="label" for="category">{{ t('What is it about') }}</label>
      <select id="category" v-model="form.category" class="input" required>
        <option value="" disabled>{{ t('Choose a category') }}</option>
        <option v-for="c in meta.categories" :key="c.slug" :value="c.slug">{{ topicName(c) }}</option>
      </select>
    </div>
    <div>
      <label class="label" for="description">{{ t('What happened') }}</label>
      <textarea id="description" v-model="form.description" class="textarea min-h-[180px]" maxlength="8000" required
        :placeholder="t('Describe what happened, when, where, and who was involved. Include dates if you can.')" />
      <div class="mt-1.5 flex justify-between text-[12px] text-ink-3">
        <span>{{ t('At least 20 characters') }}</span><span class="tabular-nums" dir="ltr">{{ descriptionCount }} / 8000</span>
      </div>
    </div>

    <div>
      <div class="label">{{ t('People involved in this complaint') }} <span class="text-ink-3 font-normal">{{ t('optional') }}</span></div>
      <p class="mb-2.5 text-[12px] leading-[18px] text-ink-3">{{ t('Add the people this complaint is about, or who saw what happened, such as a manager, supervisor or colleague. Do not add yourself.') }}</p>
      <div class="flex flex-col gap-2">
        <div v-for="(p, i) in people" :key="i" class="grid grid-cols-[1fr_auto] sm:grid-cols-[1.4fr_1fr_auto] gap-2 items-center max-sm:rounded-[12px] max-sm:border max-sm:border-line-strong max-sm:p-3">
          <input v-model="p.name" class="input" maxlength="120" :placeholder="t('Name')" :aria-label="t('Name')" />
          <input v-model="p.role" class="input max-sm:order-3 max-sm:col-span-2" maxlength="80" :placeholder="t('Job or role, if known')" :aria-label="t('Job or role, if known')" />
          <button type="button" class="btn-quiet h-10 px-2 max-sm:order-2" :aria-label="t('Remove')" @click="people.splice(i, 1)"><X :size="16" :stroke-width="1.5" /></button>
        </div>
        <button v-if="people.length < 10" type="button" class="btn-secondary self-start" @click="people.push({ name: '', role: '' })">
          <UserPlus :size="16" :stroke-width="1.5" />{{ t('Add a person') }}
        </button>
      </div>
    </div>

    <div>
      <div class="label">{{ t('Attachments (if needed)') }}</div>
      <div class="flex flex-col gap-2">
        <div v-for="(f, i) in files" :key="i" class="h-10 px-3 rounded-[8px] bg-raised flex items-center gap-2.5 text-[13px]">
          <Paperclip :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0" />
          <bdi class="truncate">{{ f.name }}</bdi>
          <span class="meta ms-auto">{{ fmtSize(f.size) }}</span>
          <button type="button" class="btn-quiet h-7 px-1.5" :aria-label="t('Remove {name}', { name: f.name })" @click="files.splice(i, 1)"><X :size="16" :stroke-width="1.5" /></button>
        </div>
        <label v-if="files.length < 5" class="btn-secondary self-start cursor-pointer">
          <Paperclip :size="16" :stroke-width="1.5" />{{ t('Attach files') }}
          <input type="file" class="sr-only" :accept="ACCEPT" multiple @change="addFiles" />
        </label>
        <p class="text-[12px] text-ink-3">{{ t('PDF, PNG, JPG, WEBP or MP4, up to 25 MB each, five files at most') }}</p>
        <p v-if="fileError" class="error">{{ fileError }}</p>
      </div>
    </div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button class="btn-primary h-10 self-start px-5" :disabled="busy">{{ busy ? t('Sending') : t(toLeaders ? 'Send message' : 'Submit complaint') }}</button>
  </form>
</template>

<style scoped>
@reference '../styles.css';
.route-card { @apply w-full rounded-[22px] border border-line bg-card px-5 py-5 sm:py-8 text-start text-[15px] leading-[22px] font-medium cursor-pointer transition-colors flex items-center gap-4 hover:border-accent; }
</style>
