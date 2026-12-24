<script setup lang="ts">
// The receipt with its progress, which moves on by itself once it is in view
import { onMounted, onUnmounted, ref } from 'vue'
import { Check } from 'lucide-vue-next'
import ReceiptSlip from '../components/ReceiptSlip.vue'
import { t } from '../i18n'
import { calm } from './motion'

const steps = [{ label: 'Submitted', when: '3 Dec, 09:14' }, { label: 'Under review', when: '3 Dec, 11:40' }, { label: 'Investigation', when: '4 Dec, 10:05' }]
const at = ref(0)
const el = ref<HTMLElement | null>(null)
let io: IntersectionObserver | undefined
let timer = 0
onMounted(() => {
  if (calm()) { at.value = 2; return }
  io = new IntersectionObserver(([e]) => {
    if (!e!.isIntersecting) return
    io?.disconnect()
    timer = window.setInterval(() => { if (++at.value >= steps.length - 1) clearInterval(timer) }, 900)
  }, { threshold: 0.6 })
  io.observe(el.value!)
})
onUnmounted(() => { io?.disconnect(); clearInterval(timer) })
</script>

<template>
  <div ref="el" class="text-ink">
    <ReceiptSlip id="WC-7K2M9QXA" preview />
    <div class="card mt-3 px-6 py-5">
      <div class="text-[12px] text-ink-3 mb-3">{{ t('Progress you can follow') }}</div>
      <ol>
        <li v-for="(s, i) in steps" :key="s.label" class="relative flex items-center gap-3 h-11">
          <span v-if="i" class="absolute start-[10px] -top-[11px] h-[22px] w-0.5 bg-line-strong"><span class="block size-full origin-top bg-accent transition-transform duration-700" :class="at >= i ? '' : 'scale-y-0'" /></span>
          <span class="relative size-[22px] rounded-full grid place-items-center transition-colors duration-500 delay-300" :class="at >= i ? 'bg-accent text-white' : 'bg-raised text-transparent'"><Check :size="13" :stroke-width="2.5" /></span>
          <span class="text-[14px] transition-colors duration-500" :class="at >= i ? 'text-ink font-medium' : 'text-ink-3'">{{ t(s.label) }}</span>
          <span class="meta ms-auto transition-opacity duration-500" :class="at >= i ? '' : 'opacity-0'">{{ t(s.when) }}</span>
        </li>
      </ol>
    </div>
  </div>
</template>
