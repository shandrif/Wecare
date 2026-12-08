<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Lock, Paperclip, X } from 'lucide-vue-next'
import { api, fmtSize, session } from '../api'
import { pick, t } from '../i18n'

defineProps<{ busy?: boolean; error?: string }>()
export interface ComplaintPayload {
  reporter_name: string; employee_no: string; store_id: number
  title: string; description: string; category: string; department_id: number | null
}
const emit = defineEmits<{ submit: [payload: ComplaintPayload, files: File[]] }>()

const meta = ref<{ categories: { slug: string; name: string; name_ar: string | null }[]; departments: { id: number; name: string; name_ar: string | null }[]
  stores: { id: number; code: string; name: string; name_ar: string | null; city: string }[] }>({ categories: [], departments: [], stores: [] })
const form = reactive({
  reporter_name: session.user?.name ?? '', employee_no: '', store_id: '' as string | number,
  title: '', description: '', category: '', department_id: '' as string | number,
})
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

// Stores grouped by city, the way employees think of them
const storesByCity = computed(() => {
  const groups = new Map<string, typeof meta.value.stores>()
  for (const s of meta.value.stores) groups.set(s.city, [...(groups.get(s.city) ?? []), s])
  return [...groups]
})

const descriptionCount = computed(() => form.description.trim().length)

function submit() {
  emit('submit', {
    reporter_name: form.reporter_name, employee_no: form.employee_no, store_id: Number(form.store_id),
    title: form.title, description: form.description, category: form.category,
    department_id: form.department_id ? Number(form.department_id) : null,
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
        <div class="sm:col-span-2">
          <label class="label" for="store">{{ t('Your store') }}</label>
          <select id="store" v-model="form.store_id" class="input" required>
            <option value="" disabled>{{ t('Choose your store') }}</option>
            <optgroup v-for="[city, list] in storesByCity" :key="city" :label="t(city)">
              <option v-for="s in list" :key="s.id" :value="s.id">{{ pick(s.name, s.name_ar) }} · {{ s.code }}</option>
            </optgroup>
          </select>
        </div>
      </div>
      <div class="mt-4 flex items-start gap-2.5 rounded-[8px] bg-accent-soft px-3 py-2.5 text-[13px] leading-[19px] text-accent-ink">
        <Lock :size="16" :stroke-width="1.5" class="shrink-0 mt-0.5" />
        <p>{{ t('Your name, employee ID and store are kept confidential. Only the team handling your complaint can see them, so they can contact you and resolve it. They are never shared with your store, your area manager or your regional manager.') }}</p>
      </div>
    </fieldset>

    <div>
      <label class="label" for="title">{{ t('Short title') }}</label>
      <input id="title" v-model="form.title" class="input" maxlength="160" :placeholder="t('For example: Salary paid late since September')" required />
    </div>
    <div class="grid sm:grid-cols-2 gap-4">
      <div>
        <label class="label" for="category">{{ t('What is it about') }}</label>
        <select id="category" v-model="form.category" class="input" required>
          <option value="" disabled>{{ t('Choose a category') }}</option>
          <option v-for="c in meta.categories" :key="c.slug" :value="c.slug">{{ pick(c.name, c.name_ar) }}</option>
        </select>
      </div>
      <div>
        <label class="label" for="department">{{ t('Department involved') }}</label>
        <select id="department" v-model="form.department_id" class="input">
          <option value="">{{ t('Not sure or prefer not to say') }}</option>
          <option v-for="d in meta.departments" :key="d.id" :value="d.id">{{ pick(d.name, d.name_ar) }}</option>
        </select>
      </div>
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
      <div class="label">{{ t('Evidence') }}</div>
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
