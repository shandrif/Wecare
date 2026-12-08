<script setup lang="ts">
import { pick, t, ts } from '../i18n'
import { computed, onMounted, ref } from 'vue'
import { api, fmtDate, session } from '../api'
import RiskTick from '../components/RiskTick.vue'

const topics = ref<any[]>([])
const selected = ref<any>(null)
const editing = ref<any>(null)
const error = ref('')
const isAdmin = session.user?.role === 'admin'
const LISTS = [
  ['employer_obligations', 'Employer obligations'],
  ['employee_rights', 'Employee rights'],
  ['required_documents', 'Documents to collect'],
  ['recommended_actions', 'Recommended actions'],
] as const

async function load() {
  topics.value = (await api('GET', '/admin/topics')).topics
  selected.value = topics.value.find((x) => x.id === selected.value?.id) ?? topics.value[0]
}
onMounted(load)

const lines = (s: string) => s.split('\n').filter(Boolean)
const groups = computed(() => [...new Set(topics.value.map((x) => x.heatmap_group))])

async function save() {
  error.value = ''
  try {
    await api('PUT', `/admin/topics/${editing.value.id}`, editing.value)
    editing.value = null
    await load()
  } catch (e) {
    error.value = (e as Error).message
  }
}
</script>

<template>
  <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Labor knowledge base') }}</h1>
  <p class="mt-1 text-ink-2 max-w-[64ch]">{{ t('Topics the compliance engine maps complaints to. References follow the Saudi Labor Law and must be checked against the current official text, which changed in 2025.') }}</p>

  <div class="mt-6 grid lg:grid-cols-[280px_minmax(0,1fr)] gap-4">
    <nav class="card p-2 self-start">
      <template v-for="g in groups" :key="g">
        <div class="px-2 pt-3 pb-1 text-[12px] text-ink-3">{{ t(g) }}</div>
        <button v-for="tp in topics.filter((x) => x.heatmap_group === g)" :key="tp.id"
          class="w-full h-9 px-2 rounded-[8px] flex items-center gap-2.5 text-[14px] text-start transition-colors"
          :class="selected?.id === tp.id ? 'bg-raised text-ink' : 'text-ink-2 hover:bg-raised'"
          @click="selected = tp; editing = null">
          <RiskTick :level="tp.risk_level" />{{ pick(tp.topic_name, tp.topic_name_ar) }}
        </button>
      </template>
    </nav>

    <section v-if="selected && !editing" class="card p-5 md:p-6 min-w-0">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-[20px] leading-[26px] font-medium">{{ pick(selected.topic_name, selected.topic_name_ar) }}</h2>
          <p class="mt-1 text-ink-2" dir="auto">{{ selected.summary }}</p>
        </div>
        <button v-if="isAdmin" class="btn-secondary shrink-0" @click="editing = { ...selected }">{{ t('Edit') }}</button>
      </div>
      <dl class="mt-5 grid grid-cols-[120px_1fr] gap-x-4 gap-y-2 text-[13px]">
        <dt class="text-ink-3">{{ t('Default risk') }}</dt><dd><RiskTick :level="selected.risk_level" :score="selected.risk_score" show-label /></dd>
        <dt class="text-ink-3">{{ t('Reference') }}</dt><dd>{{ selected.legal_reference ?? t('None') }}</dd>
        <dt class="text-ink-3">{{ t('Keywords') }}</dt><dd class="font-mono text-[12px] text-ink-2 leading-[18px]">{{ selected.keywords }}</dd>
        <dt class="text-ink-3">{{ t('Updated') }}</dt><dd class="meta">{{ fmtDate(selected.updated_at) }}</dd>
      </dl>
      <div class="mt-6 grid md:grid-cols-2 gap-6">
        <div v-for="[key, label] in LISTS" :key="key">
          <h3 class="text-[13px] font-medium">{{ t(label) }}</h3>
          <ul class="mt-2 flex flex-col gap-1 text-[13px] text-ink-2 list-disc ps-4"><li v-for="l in lines(selected[key])" :key="l" dir="auto">{{ l }}</li></ul>
        </div>
      </div>
    </section>

    <form v-if="editing" class="card p-5 md:p-6 flex flex-col gap-4 min-w-0" @submit.prevent="save">
      <h2 class="text-[20px] font-medium">{{ t('Edit {name}', { name: pick(selected.topic_name, selected.topic_name_ar) }) }}</h2>
      <div class="grid sm:grid-cols-[1fr_1fr_140px_120px] gap-3">
        <div><label class="label">{{ t('Name') }}</label><input v-model="editing.topic_name" class="input" dir="ltr" required /></div>
        <div><label class="label">{{ t('Arabic name') }}</label><input v-model="editing.topic_name_ar" class="input" dir="rtl" lang="ar" /></div>
        <div><label class="label">{{ t('Heatmap group') }}</label>
          <select v-model="editing.heatmap_group" class="input"><option v-for="g in ['Payroll', 'Leave', 'Management', 'Harassment', 'Safety', 'Other']" :key="g" :value="g">{{ t(g) }}</option></select>
        </div>
        <div><label class="label">{{ t('Risk 1 to 10') }}</label><input v-model.number="editing.risk_score" type="number" min="1" max="10" class="input" required /></div>
      </div>
      <div><label class="label">{{ t('Summary') }}</label><input v-model="editing.summary" class="input" required /></div>
      <div><label class="label">{{ t('Legal reference') }}</label><input v-model="editing.legal_reference" class="input" /></div>
      <div><label class="label">{{ t('Keywords, comma separated') }}</label><textarea v-model="editing.keywords" class="textarea min-h-[64px] font-mono text-[12px]" required /></div>
      <div class="grid md:grid-cols-2 gap-3">
        <div v-for="[key, label] in LISTS" :key="key">
          <label class="label">{{ t('{label}, one per line', { label: t(label) }) }}</label>
          <textarea v-model="editing[key]" class="textarea min-h-[120px]" required />
        </div>
      </div>
      <p v-if="error" class="error">{{ error }}</p>
      <div class="flex gap-2"><button class="btn-primary">{{ t('Save topic') }}</button><button type="button" class="btn-quiet" @click="editing = null">{{ t('Cancel') }}</button></div>
    </form>
  </div>
</template>
