<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { current, options } from './options'

const router = useRouter()
const bar = ref<HTMLElement | null>(null)
function pick(id: string) { location.hash = id; router.push('/') }
// Keep the chosen option in sight on narrow screens
const centre = () => nextTick(() => { const b = bar.value?.querySelector<HTMLElement>('[aria-pressed=true]'); if (b && bar.value) bar.value.scrollLeft = b.offsetLeft - (bar.value.clientWidth - b.offsetWidth) / 2 })
onMounted(centre); watch(current, centre)
</script>
<template>
  <nav ref="bar" dir="ltr" class="sticky top-0 z-50 h-[52px] px-2 sm:px-4 flex items-center gap-1 bg-white border-b border-black/15 font-sans overflow-x-auto [scrollbar-width:none]" aria-label="Design options">
    <button v-for="(o, i) in options" :id="`pick-${o.id}`" :key="o.id" type="button" :aria-pressed="current === i" class="h-11 px-3 rounded-[10px] text-[14px] whitespace-nowrap shrink-0 transition-colors"
      :class="[current === i ? 'bg-[#1d1b17] text-white font-medium' : 'text-[#4f4a42] hover:bg-black/5', i ? '' : 'lg:ms-auto']" @click="pick(o.id)">{{ i + 1 }}<span class="ms-1.5">{{ o.name }}</span></button>
    <span class="hidden lg:inline mx-auto ps-3 shrink-0 text-[13px] text-[#6f675d]">Sample data. Nothing you type is sent.</span>
  </nav>
  <RouterView />
</template>
