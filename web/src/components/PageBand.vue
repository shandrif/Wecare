<script setup lang="ts">
// The title band at the top of the public pages
defineProps<{ title: string; text?: string }>()
</script>

<template>
  <div class="band bg-tan text-ink overflow-hidden">
    <div class="rise px-6 md:px-8 pt-8 pb-10 md:pt-14 md:pb-16 max-w-[1100px] mx-auto">
      <h1 class="text-[30px] leading-[36px] md:text-[44px] md:leading-[50px] font-medium tracking-[-0.02em] text-balance">{{ title }}</h1>
      <p v-if="text" class="mt-3 text-[16px] leading-[26px] md:text-[17px] md:leading-[28px] text-ink/80 max-w-[40rem]">{{ text }}</p>
    </div>
  </div>
</template>

<style scoped>
/* The same long curve as the film on the landing page */
.band { border-end-end-radius: 72px; }
@media (min-width: 1024px) { .band { border-end-end-radius: 30% 100%; } }
</style>
