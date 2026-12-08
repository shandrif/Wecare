<script setup lang="ts">
import { t } from '../i18n'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'
import ReporterCase from '../components/ReporterCase.vue'

const route = useRoute()
</script>

<template>
  <RouterLink to="/my" class="btn-quiet h-8 px-2 -ms-2 mb-4"><ArrowLeft :size="16" :stroke-width="1.5" class="rtl:-scale-x-100" />{{ t('My complaints') }}</RouterLink>
  <ReporterCase :base="`/my/${route.params.id}`" />
</template>
