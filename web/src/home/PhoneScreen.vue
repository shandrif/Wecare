<script setup lang="ts">
// Four small screens of the real app, drawn, not live
import { AlarmClockPlus, ArrowRight, Banknote, HeartHandshake, LockKeyhole, Paperclip, Send } from 'lucide-vue-next'
import IPhoneMockup from '../components/inspira/IPhoneMockup.vue'
import { t } from '../i18n'

defineProps<{ step: number }>()
</script>

<template>
  <div class="relative w-[270px] h-[550px] rounded-[46px] shadow-[0_40px_70px_-30px_rgb(29_27_23/0.6)]" aria-hidden="true">
    <IPhoneMockup class="absolute inset-0 size-full" style="--screen: var(--color-page)" />
    <div class="absolute inset-x-[4.95%] inset-y-[2.2%] rounded-[34px] overflow-hidden text-ink">
      <Transition name="screen" mode="out-in">
        <div :key="step" class="size-full px-4 pt-12 pb-5 flex flex-col gap-3">
          <template v-if="step === 0">
            <div class="text-[17px] leading-[23px] font-bold">{{ t('File a complaint') }}</div>
            <div class="rounded-[12px] border border-line-strong p-3.5 flex items-center gap-2.5 text-[13px] font-medium"><AlarmClockPlus :size="18" class="text-accent shrink-0" />{{ t('Overtime') }}</div>
            <div class="rounded-[12px] border border-accent bg-accent-soft p-3.5 flex items-center gap-2.5 text-[13px] font-medium"><Banknote :size="18" class="text-accent shrink-0" />{{ t('Wages & payroll') }}<ArrowRight :size="14" class="ms-auto shrink-0 rtl:rotate-180" /></div>
            <div class="rounded-[12px] border border-line-strong p-3.5 flex items-center gap-2.5 text-[13px] leading-[18px] font-medium"><LockKeyhole :size="18" class="text-accent shrink-0" />{{ t('Classified message to senior leadership') }}</div>
          </template>
          <template v-else-if="step === 1">
            <div class="text-[17px] leading-[23px] font-bold">{{ t('What happened') }}</div>
            <div class="card p-3.5 flex flex-col gap-2.5"><i v-for="w in [92, 78, 88, 55]" :key="w" class="h-2 rounded-full bg-raised block" :style="{ width: `${w}%` }" /></div>
            <div class="rounded-[12px] border border-dashed border-accent p-3.5 flex items-center gap-2.5 text-[13px] font-medium text-accent-ink"><Paperclip :size="16" class="shrink-0" />{{ t('Attach files') }}</div>
            <div class="mt-auto rounded-[10px] bg-accent text-white text-center py-3 text-[13px] font-medium">{{ t('Submit complaint') }}</div>
          </template>
          <template v-else-if="step === 2">
            <div class="text-[17px] leading-[23px] font-bold">{{ t('Your complaint was received') }}</div>
            <div class="card p-4"><div class="text-[11px] text-ink-3">{{ t('Complaint number') }}</div><div class="font-mono text-[19px] mt-1" dir="ltr">WC-7K2M9QXA</div>
              <div class="mt-4 inline-block rotate-[-5deg] border-2 border-accent text-accent rounded-[6px] px-2 py-0.5 text-[11px] font-medium">{{ t('RECEIVED') }}</div></div>
            <div class="mt-auto mb-6 mx-auto size-24 rounded-full bg-accent-soft grid place-items-center text-accent"><HeartHandshake :size="42" :stroke-width="1.25" /></div>
          </template>
          <template v-else>
            <div class="text-[17px] leading-[23px] font-bold">{{ t('Under review') }}</div>
            <div class="self-start w-[78%] rounded-[16px] rounded-ss-[4px] bg-card border border-line p-3 flex flex-col gap-2"><i class="h-2 w-full rounded-full bg-raised" /><i class="h-2 w-2/3 rounded-full bg-raised" /></div>
            <div class="self-end w-[70%] rounded-[16px] rounded-ee-[4px] bg-accent p-3 flex flex-col gap-2"><i class="h-2 w-full rounded-full bg-white/40" /><i class="h-2 w-1/2 rounded-full bg-white/40" /></div>
            <div class="self-start w-[60%] rounded-[16px] rounded-ss-[4px] bg-card border border-line p-3"><i class="block h-2 w-full rounded-full bg-raised" /></div>
            <div class="mt-auto rounded-full border border-line-strong bg-card ps-4 pe-1.5 h-10 flex items-center justify-between text-[12px] text-ink-3">{{ t('Write a message') }}<span class="size-7 rounded-full bg-accent text-white grid place-items-center"><Send :size="13" class="rtl:-scale-x-100" /></span></div>
          </template>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.screen-enter-active { transition: opacity 260ms var(--ease-out), transform 260ms var(--ease-out); }
.screen-leave-active { transition: opacity 120ms; }
.screen-enter-from { opacity: 0; transform: translateY(16px); }
.screen-leave-to { opacity: 0; }
</style>
