<script setup lang="ts">
import { locale, pick, t, ts } from '../i18n'
import { computed, ref } from 'vue'
import { api } from '../api'
import RiskTick from '../components/RiskTick.vue'

const text = ref('')
const result = ref<any>(null)
const error = ref('')
const busy = ref(false)
const examples = computed(() => locale.value === 'ar' ? [
  'مديري يرفض الموافقة على إجازتي السنوية للسنة الثانية',
  'ثلاثة موظفين في المستودع يقولون إن رواتب أكتوبر لم تصل',
  'المشرف يصرخ على الفريق ويهدد بإلغاء التأشيرات',
] : [
  'My manager refuses to approve my annual leave for the second year',
  'Three people in the warehouse say salaries for October have not arrived',
  'A supervisor shouts at the team and threatens to cancel visas',
])

async function ask() {
  error.value = ''
  busy.value = true
  try {
    result.value = await api('POST', '/compliance/assistant', { text: text.value })
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="max-w-[880px]">
    <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Compliance assistant') }}</h1>
    <p class="mt-1 text-ink-2">{{ t('Describe a situation to get a category, risk, documents to collect and next steps. Nothing is saved as a case.') }}</p>

    <form class="mt-6 flex flex-col gap-3" @submit.prevent="ask">
      <textarea v-model="text" class="textarea min-h-[120px]" maxlength="4000" required :placeholder="t('What did the employee report')" :aria-label="t('Situation')" />
      <div class="flex flex-wrap items-center gap-2">
        <button class="btn-primary" :disabled="busy || text.trim().length < 10">{{ t(busy ? 'Analysing' : 'Analyse') }}</button>
        <span class="text-[12px] text-ink-3 ms-2">{{ t('Try:') }}</span>
        <button v-for="e in examples" :key="e" type="button" class="h-7 px-2.5 rounded-[6px] bg-raised text-[12px] text-ink-2 hover:text-ink transition-colors" @click="text = e">
          {{ e.split(' ').slice(0, 5).join(' ') }}…
        </button>
      </div>
      <p v-if="error" class="error">{{ error }}</p>
    </form>

    <section v-if="result" class="card mt-8 p-5 md:p-6 rise">
      <div class="grid sm:grid-cols-3 gap-5">
        <div><div class="text-[12px] text-ink-3">{{ t('Category') }}</div><div class="mt-1 font-medium">{{ pick(result.category_name, result.category_name_ar) }}</div></div>
        <div><div class="text-[12px] text-ink-3">{{ t('Route to') }}</div><div class="mt-1 font-medium">{{ ts(result.suggested_department) }}</div></div>
        <div><div class="text-[12px] text-ink-3">{{ t('Risk') }}</div><div class="mt-1.5"><RiskTick :level="result.risk_level" :score="result.risk_score" show-label /></div></div>
      </div>
      <p class="mt-5 text-[13px] text-ink-2" dir="auto">{{ result.rationale }}</p>
      <p class="mt-1 text-[13px] text-ink-2">{{ ts(result.escalation) }}</p>
      <div class="mt-6 grid md:grid-cols-3 gap-6">
        <div>
          <h2 class="text-[13px] font-medium">{{ t('Documents to collect') }}</h2>
          <ul class="mt-2 flex flex-col gap-1 text-[13px] text-ink-2 list-disc ps-4"><li v-for="d in result.required_documents" :key="d" dir="auto">{{ d }}</li></ul>
        </div>
        <div>
          <h2 class="text-[13px] font-medium">{{ t('Suggested actions') }}</h2>
          <ol class="mt-2 flex flex-col gap-1 text-[13px] text-ink-2 list-decimal ps-4"><li v-for="s in result.investigation_steps" :key="s" dir="auto">{{ s }}</li></ol>
        </div>
        <div>
          <h2 class="text-[13px] font-medium">{{ t('Possible compliance concerns') }}</h2>
          <ul class="mt-2 flex flex-col gap-1 text-[13px] text-ink-2 list-disc ps-4"><li v-for="x in result.concerns" :key="x" dir="auto">{{ x }}</li></ul>
        </div>
        <div v-if="result.legal_basis?.length">
          <div class="text-[12px] text-ink-3">{{ t('Falls under') }}</div>
          <ul class="mt-2 flex flex-col gap-2 text-[13px]"><li v-for="l in result.legal_basis" :key="l.reference"><div class="font-medium" dir="auto">{{ l.reference }}</div><div class="text-[12px] text-ink-2" dir="auto">{{ l.reason }}</div></li></ul>
        </div>
      </div>
      <p class="mt-6 pt-4 border-t border-line text-[12px] text-ink-3">
        {{ t(result.source === 'gemini' ? 'Answered by Gemini.' : result.source === 'claude' ? 'Answered by Claude.' : 'Answered by keyword rules. Add an AI key for fuller analysis.') }} {{ t('This is guidance for HR, not legal advice.') }}
      </p>
    </section>
  </div>
</template>
