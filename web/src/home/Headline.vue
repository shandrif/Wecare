<script setup lang="ts">
import TextGenerate from '../components/inspira/TextGenerate.vue'
import { locale } from '../i18n'
import { headlines } from './content'

// stack: one above the other with a hairline. mirror: facing each other from opposite edges (centred on phones). centre: both centred.
defineProps<{ layout: 'stack' | 'mirror' | 'centre' }>()
</script>

<template>
  <h1 class="tracking-[-0.02em]" :class="{ 'grid md:grid-cols-2 gap-3 md:gap-14 items-end max-md:text-center': layout === 'mirror', 'text-center': layout === 'centre' }">
    <!-- Filipino runs about half as long again, so it is set a step smaller -->
    <span v-for="(h, i) in headlines" :key="h.lang" :lang="h.lang" :dir="h.dir" class="block"
      :class="[h.lang === 'ar' ? 'leading-[1.4] tracking-normal font-arabic' : 'leading-[1.22]', i && layout === 'stack' ? 'mt-4 pt-4 border-t border-current/15' : i && layout === 'centre' ? 'mt-3' : '', locale === 'fil' ? 'text-[0.82em]' : '']">
      <TextGenerate v-for="(l, j) in h.lines" :key="l" :words="l" :delay="0.1 + i * 0.35 + j * 0.25" class="block text-balance" />
    </span>
  </h1>
</template>
