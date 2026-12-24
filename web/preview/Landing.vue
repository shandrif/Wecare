<script setup lang="ts">
import PublicFrame from '../src/components/PublicFrame.vue'
import { current, options } from './options'
</script>
<template><PublicFrame><component :is="options[current]!.view" :key="current" /></PublicFrame></template>
