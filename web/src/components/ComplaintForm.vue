<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Paperclip, X } from 'lucide-vue-next'
import { api, fmtSize } from '../api'
import { pick, t } from '../i18n'

const props = defineProps<{ allowAnonymousToggle?: boolean; busy?: boolean; error?: string }>()
const emit = defineEmits<{ submit: [payload: { title: string; description: string; category: string; department_id: number | null; anonymous: boolean }, files: File[]] }>()

const meta = ref<{ categories: { slug: string; name: string; name_ar: string | null }[]; departments: { id: number; name: string; name_ar: string | null }[] }>({ categories: [], departments: [] })
const form = reactive({ title: '', description: '', category: '', department_id: '' as string | number, anonymous: false })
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
    title: form.title, description: form.description, category: form.category,
    department_id: form.department_id ? Number(form.department_id) : null,
    anonymous: props.allowAnonymousToggle ? form.anonymous : true,
  }, files.value)
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="submit">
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

    <label v-if="allowAnonymousToggle" class="flex items-start gap-3 p-4 rounded-[10px] border border-line-strong cursor-pointer hover:bg-raised transition-colors">
      <input v-model="form.anonymous" type="checkbox" class="mt-0.5 size-4 accent-[#1f6b55]" />
      <span>
        <span class="block text-[14px] font-medium">{{ t('Submit anonymously') }}</span>
        <span class="block text-[13px] text-ink-2 mt-0.5">{{ t('HR will not see your name. You get a reference and PIN to follow up, and the complaint will not appear in My complaints.') }}</span>
      </span>
    </label>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button class="btn-primary h-10 self-start px-5" :disabled="busy">{{ t(busy ? 'Sending' : 'Submit complaint') }}</button>
  </form>
</template>
