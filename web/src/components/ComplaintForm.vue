<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ArrowRight, Check, ChevronDown, FileText, Lock, LockKeyhole, Paperclip, UserPlus, UsersRound, X } from 'lucide-vue-next'
import { api, fmtSize, session } from '../api'
import { pick, t } from '../i18n'
import StorePicker from './StorePicker.vue'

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
// Step 1: who receives it. HR (the usual route), or one, several or all senior leaders directly.
const step = ref<'route' | 'form'>('route')
const route = ref<'hr' | 'leader'>('hr')
const toLeaders = computed(() => route.value === 'leader')
const options = [
  { v: 'hr', icon: FileText, title: 'File a complaint', body: 'The usual route. HR reviews it and involves Investigation or Compliance if needed.' },
  { v: 'leader', icon: LockKeyhole, title: 'Classified message to senior leadership', body: 'Skip HR. Only the leaders you tick see it, unless one of them decides to involve a team.' },
] as const
const leaderList = ref<HTMLElement | null>(null)
const heading = ref<HTMLElement | null>(null)
/** HR opens the form at once; leadership first asks which leaders */
async function choose(v: 'hr' | 'leader') {
  route.value = v
  if (v === 'hr') return next()
  await nextTick()
  leaderList.value?.scrollIntoView({ block: 'nearest' })
}
const chosen = ref<number[]>([])
const allChosen = computed(() => meta.value.leaders.length > 0 && chosen.value.length === meta.value.leaders.length)
function toggleAll() { chosen.value = allChosen.value ? [] : meta.value.leaders.map((l) => l.id) }
const canContinue = computed(() => !toLeaders.value || chosen.value.length > 0)
const leaderLabel = (l: { name: string; title: string | null }) => (l.title && l.title !== l.name ? `${t(l.title)} · ${l.name}` : l.title ? t(l.title) : l.name)
const sendingTo = computed(() => route.value === 'hr' ? t('HR team')
  : meta.value.leaders.filter((l) => chosen.value.includes(l.id)).map((l) => (l.title ? t(l.title) : l.name)).join(', '))
async function next() {
  if (!canContinue.value) return
  step.value = 'form'
  await nextTick()
  heading.value?.focus({ preventScroll: true })
  window.scrollTo({ top: 0 })
}
const form = reactive({
  reporter_name: session.user?.name ?? '', employee_no: '', store_id: '' as number | '',
  title: '', description: '', category: '', phone: '',
})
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
  emit('submit', {
    reporter_name: form.reporter_name.trim(), employee_no: form.employee_no.trim(), phone: form.phone.trim(), store_id: Number(form.store_id),
    title: form.title, description: form.description, category: form.category,
    people: people.value.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), role: p.role.trim() })),
    leaders: toLeaders.value ? [...chosen.value] : [],
  }, files.value)
}
</script>

<template>
  <!-- Step 1: who should receive it -->
  <div v-if="step === 'route'" class="flex flex-col gap-5">
    <div>
      <h2 class="text-[18px] leading-[26px] font-medium">{{ t('Who should receive your complaint?') }}</h2>
      <p class="mt-1 text-[14px] text-ink-2">{{ t('Choose HR, or send it straight to senior leadership.') }}</p>
    </div>
    <div class="grid sm:grid-cols-2 gap-3">
      <button v-for="o in options" :key="o.v" type="button" :aria-expanded="o.v === 'leader' ? toLeaders : undefined"
        class="rounded-[12px] border px-4 py-4 text-start cursor-pointer transition-colors flex items-start gap-3"
        :class="o.v === 'leader' && toLeaders ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-raised'" @click="choose(o.v)">
        <component :is="o.icon" :size="20" :stroke-width="1.5" class="mt-0.5 shrink-0 text-accent-ink" />
        <span class="flex-1">
          <span class="block text-[15px] leading-[22px] font-medium">{{ t(o.title) }}</span>
          <span class="block mt-0.5 text-[13px] leading-[19px] text-ink-2">{{ t(o.body) }}</span>
        </span>
        <component :is="o.v === 'hr' ? ArrowRight : ChevronDown" :size="16" :stroke-width="1.5" class="mt-1 shrink-0 text-ink-3"
          :class="o.v === 'hr' ? 'rtl:rotate-180' : toLeaders ? 'rotate-180' : ''" />
      </button>
    </div>

    <fieldset v-if="toLeaders" ref="leaderList" class="rounded-[12px] border border-line-strong p-4 sm:p-5">
      <legend class="px-1 text-[14px] font-medium">{{ t('Send it to') }}</legend>
      <p class="text-[13px] text-ink-2">{{ t('Tick one, several or all leaders. Each one you tick can see your complaint.') }}</p>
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
    </fieldset>

    <button v-if="toLeaders" type="button" class="btn-primary h-11 self-start px-5" :disabled="!canContinue" @click="next">
      {{ t('Continue') }}<ArrowRight :size="16" :stroke-width="1.5" class="rtl:rotate-180" />
    </button>
  </div>

  <form v-else class="flex flex-col gap-5" @submit.prevent="submit">
    <h2 ref="heading" tabindex="-1" class="text-[18px] leading-[26px] font-medium outline-none">{{ t(toLeaders ? 'Classified message to senior leadership' : 'File a complaint') }}</h2>
    <div v-if="meta.leaders.length" class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] bg-accent-soft px-4 py-3 text-[14px] text-accent-ink">
      <Check :size="16" :stroke-width="1.5" class="shrink-0" />
      <span>{{ t('Sending to') }}: <strong class="font-medium">{{ sendingTo }}</strong></span>
      <button type="button" class="ms-auto text-[13px] underline underline-offset-2 hover:no-underline" @click="step = 'route'">{{ t('Change') }}</button>
    </div>
    <fieldset class="rounded-[12px] border border-line-strong p-4 sm:p-5">
      <legend class="px-1 text-[14px] font-medium">{{ t('About you') }}</legend>
      <div class="grid sm:grid-cols-2 gap-4">
        <div class="sm:col-span-2">
          <label class="label" for="store">{{ t('Your branch') }}</label>
          <StorePicker id="store" v-model="form.store_id" :stores="meta.stores" />
          <p class="mt-1 text-[12px] text-ink-3">{{ t('Required. You need it with your complaint number to follow your complaint.') }}</p>
        </div>
        <div>
          <label class="label" for="reporter_name">{{ t('Full name') }} <span class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
          <input id="reporter_name" v-model="form.reporter_name" class="input" maxlength="120" autocomplete="name" />
        </div>
        <div>
          <label class="label" for="employee_no">{{ t('Employee ID') }} <span class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
          <input id="employee_no" v-model="form.employee_no" class="input font-mono" dir="ltr" maxlength="40" autocomplete="off" pattern="[A-Za-z0-9\-]+" />
        </div>
        <div>
          <label class="label" for="phone">{{ t('Mobile number') }} <span class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
          <input id="phone" v-model="form.phone" type="tel" class="input font-mono" dir="ltr" maxlength="20" autocomplete="tel" inputmode="tel"
            pattern="\+?[0-9 ()\-]{7,20}" placeholder="05X XXX XXXX" />
          <p v-if="!toLeaders" class="mt-1 text-[12px] text-ink-3">{{ t('So HR can call you about it') }}</p>
        </div>
      </div>
      <p class="mt-3 text-[12px] leading-[18px] text-ink-3">{{ t('Your name, employee ID and mobile number are optional. Without them we can only reply inside the complaint, so check it with your complaint number and branch.') }}</p>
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
        <option v-for="c in meta.categories" :key="c.slug" :value="c.slug">{{ pick(c.name, c.name_ar) }}</option>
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
