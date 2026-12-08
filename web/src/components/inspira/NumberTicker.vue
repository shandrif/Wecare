<!-- Inspira UI Number Ticker (https://inspira-ui.com, MIT), written from its documented API -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { intlLocale } from '../../i18n'
import { TransitionPresets, usePreferredReducedMotion, useTransition } from '@vueuse/core'

const props = withDefaults(defineProps<{
  value: number
  direction?: 'up' | 'down'
  decimalPlaces?: number
  delay?: number
  duration?: number
  transition?: keyof typeof TransitionPresets
}>(), { direction: 'up', decimalPlaces: 0, delay: 0, duration: 1000, transition: 'easeOutCubic' })

const reduced = usePreferredReducedMotion()
const source = ref(props.direction === 'down' ? props.value : 0)
const output = useTransition(source, {
  duration: computed(() => (reduced.value === 'reduce' ? 0 : props.duration)),
  delay: props.delay,
  transition: TransitionPresets[props.transition],
})

onMounted(() => { source.value = props.direction === 'down' ? 0 : props.value })
watch(() => props.value, (v) => { source.value = v })

const text = computed(() => output.value.toLocaleString(intlLocale.value, {
  minimumFractionDigits: props.decimalPlaces, maximumFractionDigits: props.decimalPlaces,
}))
</script>

<template>
  <span class="tabular-nums">{{ text }}</span>
</template>
