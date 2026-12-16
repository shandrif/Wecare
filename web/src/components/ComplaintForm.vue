<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Lock, Paperclip, UserPlus, X } from 'lucide-vue-next'
import { api, fmtSize, session } from '../api'
import { pick, t } from '../i18n'
import StorePicker from './StorePicker.vue'

defineProps<{ busy?: boolean; error?: string }>()
export interface ComplaintPayload {
  reporter_name: string; employee_no: string; phone: string; store_id: number
  title: string; description: string; category: string
  people: { name: string; role: string; relation: 'involved' | 'witness' }[]
  direct_to: number | null
}
const emit = defineEmits<{ submit: [payload: ComplaintPayload, files: File[]] }>()

const meta = ref<{ categories: { slug: string; name: string; name_ar: string | null }[]; departments: { id: number; name: string; name_ar: string | null }[]
  stores: { id: number; code: string; name: string; name_ar: string | null; city: string }[]
  leaders: { id: number; name: string; title: string | null }[] }>({ categories: [], departments: [], stores: [], leaders: [] })
// Who receives it: HR (the usual route) or one senior leader directly
const route = ref<'hr' | 'leader'>('hr')
const leaderId = ref<number | ''>('')
const form = reactive({
  reporter_name: session.user?.name ?? '', employee_no: '', store_id: '' as number | '',
  title: '', description: '', category: '', phone: '',
})
const people = ref<{ name: string; role: string; relation: 'involved' | 'witness' }[]>([])
const files = ref<File[]>([])
const fileError = ref('')
const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.mp4'

onMounted(async () => { meta.value = await api('GET', '/meta') })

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
    reporter_name: form.reporter_name, employee_no: form.employee_no, phone: form.phone.trim(), store_id: Number(form.store_id),
    title: form.title, description: form.description, category: form.category,
    people: people.value.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), role: p.role.trim(), relation: p.relation })),
    direct_to: route.value === 'leader' && leaderId.value ? Number(leaderId.value) : null,
  }, files.value)
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="submit">
    <fieldset class="rounded-[12px] border border-line-strong p-4 sm:p-5">
      <legend class="px-1 text-[14px] font-medium">{{ t('About you') }}</legend>
      <div class="grid sm:grid-cols-2 gap-4">
        <div>
          <label class="label" for="reporter_name">{{ t('Full name') }}</label>
          <input id="reporter_name" v-model="form.reporter_name" class="input" maxlength="120" autocomplete="name" required />
        </div>
        <div>
          <label class="label" for="employee_no">{{ t('Employee ID') }}</label>
          <input id="employee_no" v-model="form.employee_no" class="input font-mono" dir="ltr" maxlength="40" autocomplete="off" pattern="[A-Za-z0-9\-]+" required />
        </div>
        <div>
          <label class="label" for="phone">{{ t('Mobile number') }} <span class="text-ink-3 font-normal">{{ t('optional') }}</span></label>
          <input id="phone" v-model="form.phone" type="tel" class="input font-mono" dir="ltr" maxlength="20" autocomplete="tel" inputmode="tel"
            pattern="\+?[0-9 ()\-]{7,20}" placeholder="05X XXX XXXX" />
          <p class="mt-1 text-[12px] text-ink-3">{{ t('So HR can call you about it') }}</p>
        </div>
        <div>
          <label class="label" for="store">{{ t('Your store') }}</label>
          <StorePicker id="store" v-model="form.store_id" :stores="meta.stores" />
        </div>
      </div>
      <div class="mt-4 flex items-start gap-2.5 rounded-[8px] bg-accent-soft px-3 py-2.5 text-[13px] leading-[19px] text-accent-ink">
        <Lock :size="16" :stroke-width="1.5" class="shrink-0 mt-0.5" />
        <p>{{ t('Your name, employee ID, mobile number and store are kept confidential. Only the team handling your complaint can see them, so they can contact you and resolve it. They are never shared with your store, your area manager or your regional manager.') }}</p>
      </div>
    </fieldset>

    <fieldset v-if="meta.leaders.length" class="rounded-[12px] border border-line-strong p-4 sm:p-5">
      <legend class="px-1 text-[14px] font-medium">{{ t('Who should receive your complaint?') }}</legend>
      <div class="grid sm:grid-cols-2 gap-2.5">
        <label v-for="o in [{ v: 'hr', title: 'HR team', body: 'The usual route. HR reviews it and involves Investigation or Compliance if needed.' },
          { v: 'leader', title: 'A senior leader directly', body: 'Skip HR. Only the leader you choose sees it, unless they decide to involve a team.' }]" :key="o.v"
          class="rounded-[10px] border px-4 py-3 cursor-pointer transition-colors"
          :class="route === o.v ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-raised'">
          <input v-model="route" type="radio" name="route" :value="o.v" class="sr-only" />
          <div class="text-[14px] font-medium" :class="route === o.v ? 'text-accent-ink' : ''">{{ t(o.title) }}</div>
          <div class="mt-0.5 text-[12px] leading-[18px] text-ink-2">{{ t(o.body) }}</div>
        </label>
      </div>
      <div v-if="route === 'leader'" class="mt-3">
        <label class="label" for="leader">{{ t('Send it to') }}</label>
        <select id="leader" v-model="leaderId" class="input" required>
          <option value="" disabled>{{ t('Choose a leader') }}</option>
          <option v-for="l in meta.leaders" :key="l.id" :value="l.id">{{ l.title ? `${t(l.title)} · ${l.name}` : l.name }}</option>
        </select>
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
        <div v-for="(p, i) in people" :key="i" class="grid grid-cols-[1fr_auto] sm:grid-cols-[1.4fr_1fr_auto_auto] gap-2 items-center max-sm:rounded-[12px] max-sm:border max-sm:border-line-strong max-sm:p-3">
          <input v-model="p.name" class="input" maxlength="120" :placeholder="t('Name')" :aria-label="t('Name')" />
          <input v-model="p.role" class="input max-sm:order-3" maxlength="80" :placeholder="t('Job or role, if known')" :aria-label="t('Job or role, if known')" />
          <select v-model="p.relation" class="input max-sm:order-4" :aria-label="t('How they are involved')">
            <option value="involved">{{ t('Involved') }}</option>
            <option value="witness">{{ t('Witness') }}</option>
          </select>
          <button type="button" class="btn-quiet h-10 px-2 max-sm:order-2" :aria-label="t('Remove')" @click="people.splice(i, 1)"><X :size="16" :stroke-width="1.5" /></button>
        </div>
        <button v-if="people.length < 10" type="button" class="btn-secondary self-start" @click="people.push({ name: '', role: '', relation: 'involved' })">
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
    <button class="btn-primary h-10 self-start px-5" :disabled="busy">{{ t(busy ? 'Sending' : 'Submit complaint') }}</button>
  </form>
</template>
