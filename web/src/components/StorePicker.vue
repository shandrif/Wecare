<!-- Type a store name, ID or city and pick from the suggestions. Only a store from the list counts as chosen. -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { pick, t } from '../i18n'

interface Store { id: number; code: string; name: string; name_ar: string | null; city: string }

const props = defineProps<{ stores: Store[]; id?: string; optional?: boolean }>()
const model = defineModel<number | ''>({ required: true })

const query = ref('')
const open = ref(false)
const active = ref(0)
const input = ref<HTMLInputElement | null>(null)

const label = (s: Store) => `${pick(s.name, s.name_ar)} · ${s.code}`
const norm = (v: string) => v.toLowerCase().replace(/\s+/g, ' ').trim()

const matches = computed(() => {
  const q = norm(query.value)
  if (!q) return props.stores.slice(0, 8)
  const scored: { s: Store; rank: number }[] = []
  for (const s of props.stores) {
    const code = s.code.toLowerCase()
    const names = [s.name, s.name_ar ?? ''].map(norm)
    const cities = [s.city, t(s.city)].map(norm)
    let rank = -1
    if (code === q) rank = 0
    else if (code.startsWith(q)) rank = 1
    else if (names.some((n) => n.startsWith(q))) rank = 2
    else if (names.some((n) => n.includes(q))) rank = 3
    else if (cities.some((c) => c.startsWith(q))) rank = 4
    if (rank >= 0) scored.push({ s, rank })
  }
  return scored.sort((a, b) => a.rank - b.rank || a.s.name.localeCompare(b.s.name)).slice(0, 8).map((x) => x.s)
})

// Show the chosen store's name in the box, and drop the choice when the text no longer matches it
watch([model, () => props.stores], () => {
  const s = props.stores.find((x) => x.id === model.value)
  if (s && query.value !== label(s)) query.value = label(s)
}, { immediate: true })

function onInput() {
  const s = props.stores.find((x) => x.id === model.value)
  if (s && query.value !== label(s)) model.value = ''
  open.value = true
  active.value = 0
}

function choose(s: Store) {
  model.value = s.id
  query.value = label(s)
  open.value = false
  input.value?.setCustomValidity('')
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') { e.preventDefault(); open.value = true; active.value = Math.min(active.value + 1, matches.value.length - 1) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); active.value = Math.max(active.value - 1, 0) }
  else if (e.key === 'Enter' && open.value && matches.value[active.value]) { e.preventDefault(); choose(matches.value[active.value]) }
  else if (e.key === 'Escape') open.value = false
}

// The form can't be sent until a store from the list is picked. An optional store may also be left empty
watch([model, query], () => input.value?.setCustomValidity(model.value || (props.optional && !query.value.trim()) ? '' : t('Choose your branch from the list')), { flush: 'post' })
</script>

<template>
  <div class="relative">
    <input
      :id="id"
      ref="input"
      v-model="query"
      class="input"
      role="combobox"
      :aria-expanded="open"
      :aria-controls="`${id}-list`"
      :aria-activedescendant="open && matches[active] ? `${id}-opt-${matches[active].id}` : undefined"
      aria-autocomplete="list"
      autocomplete="off"
      :placeholder="t('Type your branch name or code')"
      :required="!optional"
      @input="onInput"
      @focus="open = true"
      @blur="open = false"
      @keydown="onKey"
    />
    <ul
      v-if="open"
      :id="`${id}-list`"
      role="listbox"
      class="absolute z-20 mt-1 w-full max-h-[288px] overflow-auto rounded-[10px] border border-line bg-card p-1 shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
    >
      <li
        v-for="(s, i) in matches"
        :id="`${id}-opt-${s.id}`"
        :key="s.id"
        role="option"
        :aria-selected="model === s.id"
        class="h-9 px-3 rounded-[6px] flex items-center gap-3 cursor-pointer text-[14px]"
        :class="i === active ? 'bg-raised' : ''"
        @mousedown.prevent="choose(s)"
        @mouseenter="active = i"
      >
        <span class="truncate">{{ pick(s.name, s.name_ar) }}</span>
        <span class="meta" dir="ltr">{{ s.code }}</span>
        <span class="ms-auto text-[12px] text-ink-3 shrink-0">{{ t(s.city) }}</span>
      </li>
      <li v-if="!matches.length" class="h-9 px-3 flex items-center text-[13px] text-ink-3">{{ t('No branch matches') }}</li>
    </ul>
  </div>
</template>
