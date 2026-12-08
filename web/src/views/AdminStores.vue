<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Search } from 'lucide-vue-next'
import { api } from '../api'
import { pick, t } from '../i18n'

interface Store {
  id: number; code: string; name: string; name_ar: string | null; city: string; region: string
  area_manager: string; regional_manager: string; active: number; complaints: number
}
const FIELDS = [
  ['code', 'Store ID'], ['name', 'Store name'], ['name_ar', 'Arabic name'], ['city', 'City'],
  ['region', 'Region'], ['area_manager', 'Area manager'], ['regional_manager', 'Regional ops manager'],
] as const
type Form = Record<(typeof FIELDS)[number][0], string>
const blank = (): Form => ({ code: '', name: '', name_ar: '', city: '', region: '', area_manager: '', regional_manager: '' })

const stores = ref<Store[]>([])
const q = ref('')
const showClosed = ref(false)
const adding = ref(false)
const form = reactive<Form>(blank())
const editId = ref<number | null>(null)
const edit = reactive<Form>(blank())
const message = ref('')

async function load() { stores.value = (await api('GET', '/admin/stores')).stores }
onMounted(load)

// Suggestions so a new store reuses the exact names already in use, which keeps the dashboard grouping clean
const options = computed(() => Object.fromEntries((['city', 'region', 'area_manager', 'regional_manager'] as const)
  .map((f) => [f, [...new Set(stores.value.map((s) => s[f]))].sort()])))

const shown = computed(() => {
  const needle = q.value.trim().toLowerCase()
  return stores.value.filter((s) => (showClosed.value || s.active)
    && (!needle || [s.code, s.name, s.city, s.area_manager, s.regional_manager].some((v) => v.toLowerCase().includes(needle))))
})
const activeCount = computed(() => stores.value.filter((s) => s.active).length)

async function run(fn: () => Promise<unknown>, ok: string) {
  message.value = ''
  try {
    await fn()
    await load()
    message.value = ok
  } catch (e) {
    message.value = (e as Error).message
  }
}
const create = () => run(async () => {
  await api('POST', '/admin/stores', form)
  Object.assign(form, blank())
  adding.value = false
}, t('Store added'))
function startEdit(s: Store) {
  editId.value = s.id
  Object.assign(edit, { ...s, name_ar: s.name_ar ?? '' })
}
const save = () => run(async () => {
  await api('PATCH', `/admin/stores/${editId.value}`, edit)
  editId.value = null
}, t('Saved'))
const setActive = (s: Store, active: boolean) => run(() => api('PATCH', `/admin/stores/${s.id}`, { active }), t(active ? 'Store reopened' : 'Store closed'))
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Stores') }}</h1>
      <p class="mt-1 text-ink-2">{{ t('{n} active stores. Complaints are grouped by each store\'s area manager and regional ops manager.', { n: activeCount }) }}</p>
    </div>
    <button class="btn-primary" @click="adding = !adding">{{ t('Add store') }}</button>
  </div>
  <p v-if="message" class="mt-3 text-[13px] text-ink-2" role="status">{{ message }}</p>

  <datalist v-for="(list, f) in options" :id="`dl-${f}`" :key="f"><option v-for="o in list" :key="o" :value="o" /></datalist>

  <form v-if="adding" class="card mt-6 p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end rise" @submit.prevent="create">
    <div v-for="[f, label] in FIELDS" :key="f">
      <label class="label" :for="`new-${f}`">{{ t(label) }}<span v-if="f === 'name_ar'" class="font-normal text-ink-3"> · {{ t('optional') }}</span></label>
      <input :id="`new-${f}`" v-model="form[f]" class="input" :class="f === 'code' ? 'font-mono uppercase' : ''"
        :dir="f === 'name_ar' ? 'rtl' : 'ltr'" :list="f in options ? `dl-${f}` : undefined" :required="f !== 'name_ar'" />
    </div>
    <div class="flex gap-2">
      <button class="btn-primary">{{ t('Create store') }}</button>
      <button type="button" class="btn-quiet" @click="adding = false">{{ t('Cancel') }}</button>
    </div>
  </form>

  <div class="mt-6 flex flex-wrap items-center gap-3">
    <div class="relative w-full sm:w-[300px]">
      <Search :size="16" :stroke-width="1.5" class="absolute start-3 top-1/2 -translate-y-1/2 text-ink-3" />
      <input v-model="q" class="input ps-9" :placeholder="t('Search')" :aria-label="t('Search stores, cities or managers')" />
    </div>
    <label class="flex items-center gap-2 text-[13px] text-ink-2 cursor-pointer">
      <input v-model="showClosed" type="checkbox" class="accent-[#1f6b55]" />{{ t('Show closed stores') }}
    </label>
  </div>

  <div class="card mt-4 overflow-x-auto">
    <table class="w-full text-[13px] min-w-[1000px]">
      <thead>
        <tr class="text-start text-[12px] text-ink-3 border-b border-line">
          <th class="font-normal text-start px-5 h-10">{{ t('Store') }}</th>
          <th class="font-normal text-start px-3">{{ t('City') }}</th>
          <th class="font-normal text-start px-3">{{ t('Area manager') }}</th>
          <th class="font-normal text-start px-3">{{ t('Regional ops manager') }}</th>
          <th class="font-normal text-end px-3">{{ t('Complaints') }}</th>
          <th class="font-normal text-end px-5" />
        </tr>
      </thead>
      <tbody>
        <template v-for="s in shown" :key="s.id">
          <tr v-if="editId === s.id" class="border-b border-line bg-raised/60">
            <td colspan="6" class="px-5 py-4">
              <form class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end" @submit.prevent="save">
                <div v-for="[f, label] in FIELDS" :key="f">
                  <label class="label" :for="`edit-${f}`">{{ t(label) }}</label>
                  <input :id="`edit-${f}`" v-model="edit[f]" class="input" :class="f === 'code' ? 'font-mono uppercase' : ''"
                    :dir="f === 'name_ar' ? 'rtl' : 'ltr'" :list="f in options ? `dl-${f}` : undefined" :required="f !== 'name_ar'" />
                </div>
                <div class="flex gap-2">
                  <button class="btn-primary">{{ t('Save') }}</button>
                  <button type="button" class="btn-quiet" @click="editId = null">{{ t('Cancel') }}</button>
                </div>
              </form>
              <p class="mt-3 text-[12px] text-ink-3">{{ t('Changing the area manager or regional ops manager moves this store\'s complaint history with it.') }}</p>
            </td>
          </tr>
          <tr v-else class="border-b border-line last:border-0" :class="s.active ? '' : 'text-ink-3'">
            <td class="px-5 h-11">
              {{ pick(s.name, s.name_ar) }} <bdi class="meta">{{ s.code }}</bdi>
              <span v-if="!s.active" class="ms-2 text-[12px]">{{ t('Closed') }}</span>
            </td>
            <td class="px-3 text-ink-2">{{ t(s.city) }} <span class="text-ink-3">· {{ t(s.region) }}</span></td>
            <td class="px-3">{{ s.area_manager }}</td>
            <td class="px-3 text-ink-2">{{ s.regional_manager }}</td>
            <td class="px-3 text-end">
              <RouterLink v-if="s.complaints" :to="{ path: '/cases', query: { store: s.id } }" class="font-mono tabular-nums hover:text-accent-ink">{{ s.complaints }}</RouterLink>
              <span v-else class="font-mono tabular-nums text-ink-3">0</span>
            </td>
            <td class="px-5 text-end whitespace-nowrap">
              <button class="btn-quiet h-8 px-2 text-[13px]" @click="startEdit(s)">{{ t('Edit') }}</button>
              <button class="btn-quiet h-8 px-2 text-[13px]" @click="setActive(s, !s.active)">{{ t(s.active ? 'Close' : 'Reopen') }}</button>
            </td>
          </tr>
        </template>
        <tr v-if="!shown.length"><td colspan="6" class="px-5 py-12 text-center text-ink-3">{{ t('No stores match') }}</td></tr>
      </tbody>
    </table>
  </div>
</template>
