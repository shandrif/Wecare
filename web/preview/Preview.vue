<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import { current, options } from './options'

const router = useRouter()
function pick(id: string) { location.hash = id; router.push('/') }
</script>
<template>
  <nav dir="ltr" class="sticky top-0 z-50 h-[52px] px-2 sm:px-4 flex items-center justify-center gap-1 bg-white border-b border-black/15 font-sans" aria-label="Design options">
    <button v-for="(o, i) in options" :id="`pick-${o.id}`" :key="o.id" type="button" :aria-pressed="current === i" class="h-11 px-2.5 sm:px-5 rounded-[10px] text-[14px] whitespace-nowrap transition-colors"
      :class="current === i ? 'bg-[#1d1b17] text-white font-medium' : 'text-[#4f4a42] hover:bg-black/5'" @click="pick(o.id)">{{ i + 1 }}<span class="ms-1.5">{{ o.name }}</span></button>
    <span class="hidden md:inline ms-4 text-[13px] text-[#6f675d]">Preview with sample data. Nothing you type is sent.</span>
  </nav>
  <RouterView />
</template>
