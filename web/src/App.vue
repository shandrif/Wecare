<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import AppShell from './components/AppShell.vue'

const route = useRoute()
</script>

<template>
  <AppShell v-if="route.meta.shell"><RouterView :key="route.fullPath" /></AppShell>
  <RouterView v-else />
</template>
