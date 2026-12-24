<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import AppShell from './components/AppShell.vue'
import AuroraBackground from './components/inspira/AuroraBackground.vue'

const route = useRoute()
// Keyed by path, not full URL: filters and search change the query and must not rebuild the page
</script>

<template>
  <!-- One aurora behind every page; it shows wherever a page has no background of its own -->
  <AuroraBackground fixed>
    <AppShell v-if="route.meta.shell"><RouterView :key="route.path" /></AppShell>
    <RouterView v-else />
  </AuroraBackground>
</template>
