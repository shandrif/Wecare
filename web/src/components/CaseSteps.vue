<script setup lang="ts">
// The case as a short process: where it is, who holds it, and the one thing to do next.
import { computed, reactive, ref, watch } from 'vue'
import { Check } from 'lucide-vue-next'
import { api, fmtDate } from '../api'
import { t } from '../i18n'

const props = defineProps<{ c: any; role: string; investigators: { id: number; name: string }[] }>()
const emit = defineEmits<{ done: [message: string] }>()

type Stage = 'review' | 'investigate' | 'decide' | 'signoff' | 'employee' | 'closed'

const stage = computed<Stage>(() => {
  const { status, signoff, findings_sent_at } = props.c
  if (status === 'closed') return 'closed'
  if (status === 'resolved') return 'employee'
  if (signoff) return 'signoff'
  if (status === 'action_required') return 'decide'
  if (status === 'assigned' || status === 'investigation') return findings_sent_at ? 'decide' : 'investigate'
  return 'review'
})

const steps = computed(() => {
  const all: { key: Stage; label: string; who: string }[] = [
    { key: 'review', label: 'Review and assign', who: 'HR' },
    { key: 'investigate', label: 'Investigate', who: 'Investigator' },
    { key: 'decide', label: 'Decide and fix', who: 'HR' },
    { key: 'signoff', label: 'Compliance sign-off', who: 'Compliance' },
    { key: 'employee', label: 'Employee checks', who: 'Employee' },
    { key: 'closed', label: 'Closed', who: '' },
  ]
  return props.c.needs_signoff ? all : all.filter((s) => s.key !== 'signoff')
})
const current = computed(() => steps.value.findIndex((s) => s.key === stage.value))

const isHr = computed(() => ['hr', 'admin'].includes(props.role))
const isInvestigator = computed(() => ['investigator', 'admin'].includes(props.role))
const isCompliance = computed(() => ['compliance', 'admin'].includes(props.role))
const findings = computed(() => props.c.investigations.filter((f: any) => f.kind === 'finding').length)
// High and critical outcomes go to Compliance first, unless Compliance already signed off this round
const viaCompliance = computed(() => props.c.needs_signoff && !props.c.signed_off_at && props.role === 'hr')
const actionPlan = computed(() => [...props.c.events].reverse().find((e: any) => e.status === 'action_required')?.note)

const form = reactive({ investigator: '' as number | '', choice: 'resolve', text: '', summary: '', decision: '' })
const direct = ref(false) // HR solves a simple complaint without an investigation
watch(stage, () => { form.text = ''; form.choice = 'resolve'; direct.value = false })
const busy = ref(false)
const error = ref('')

async function run(fn: () => Promise<unknown>, message: string) {
  busy.value = true
  error.value = ''
  try {
    await fn()
    form.text = ''
    form.summary = ''
    form.decision = ''
    emit('done', message)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = false
  }
}

const base = `/complaints/${props.c.id}`
const assign = () => run(() => api('PATCH', `${base}/assign`, { investigator_id: form.investigator }), t('Investigator assigned'))
const sendFindings = () => run(() => api('POST', `${base}/send-findings`, { note: form.summary || undefined }), t('Findings sent to HR'))
function decide() {
  if (form.choice === 'back') return run(() => api('POST', `${base}/send-back`, { note: form.text }), t('Sent back to the investigator'))
  if (form.choice === 'action') return run(() => api('PATCH', `${base}/status`, { status: 'action_required', note: form.text }), t('Status updated'))
  if (viaCompliance.value) return run(() => api('POST', `${base}/signoff`, { status: 'resolved', note: form.text }), t('Sent to Compliance for sign-off'))
  return run(() => api('PATCH', `${base}/status`, { status: 'resolved', note: form.text }), t('Complaint resolved'))
}
const signoff = (approve: boolean) => run(() => api('POST', `${base}/signoff/decide`, { approve, note: form.decision || undefined }), t(approve ? 'Signed off' : 'Returned to HR'))

const choices = computed(() => [
  { key: 'resolve', label: 'The problem is fixed', hint: viaCompliance.value ? 'Write what was done. Compliance approves it, then the employee sees it' : 'Write what was done. The employee sees this' },
  ...(props.c.status === 'action_required' ? [] : [{ key: 'action', label: 'Action is still needed', hint: 'Write what will be done and by when. The employee sees this' }]),
  ...(props.c.assigned_to ? [{ key: 'back', label: 'Need more investigation', hint: 'Write what is missing. Only the investigator sees this' }] : []),
])
const minLength = computed(() => (form.choice === 'back' ? 3 : 5))
</script>

<template>
  <section class="card p-5 md:p-6">
    <ol class="grid gap-2" :style="{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }" :aria-label="t('Case progress')">
      <li v-for="(s, i) in steps" :key="s.key" class="min-w-0" :aria-current="i === current ? 'step' : undefined">
        <div class="h-1 rounded-full" :class="i < current || stage === 'closed' ? 'bg-accent' : i === current ? 'bg-accent/45' : 'bg-line-strong'" />
        <div class="mt-2 flex items-center gap-1.5 text-[12px]" :class="i === current ? 'text-ink font-medium' : i < current ? 'text-ink-2' : 'text-ink-3'">
          <Check v-if="i < current || stage === 'closed'" :size="14" :stroke-width="1.5" class="shrink-0 text-accent-ink" />
          <span class="truncate">{{ i + 1 }}. {{ t(s.label) }}</span>
        </div>
        <div v-if="s.who" class="hidden md:block text-[11px] text-ink-3 truncate">{{ t(s.who) }}</div>
      </li>
    </ol>

    <div class="mt-5 pt-5 border-t border-line">
      <h2 class="text-[15px] font-medium">{{ t(stage === 'closed' ? 'Case closed' : 'Next step') }}</h2>

      <!-- 1. HR reviews and assigns -->
      <template v-if="stage === 'review' && !direct">
        <template v-if="isHr">
          <p class="mt-1 text-[13px] text-ink-2">{{ t('Read the complaint and the AI severity, then choose who investigates') }}</p>
          <form class="mt-3 flex flex-wrap gap-2" @submit.prevent="assign">
            <select v-model="form.investigator" class="input w-auto min-w-[220px]" required :aria-label="t('Investigator')">
              <option value="" disabled>{{ t('Choose an investigator') }}</option>
              <option v-for="u in investigators" :key="u.id" :value="u.id">{{ u.name }}</option>
            </select>
            <button class="btn-primary" :disabled="busy || !form.investigator">{{ t('Assign and start investigation') }}</button>
          </form>
          <p v-if="!investigators.length" class="mt-1.5 text-[12px] text-ink-3">{{ t('No investigators yet. An admin can add them under Users.') }}</p>
          <button type="button" class="mt-3 text-[13px] text-accent-ink hover:underline" @click="direct = true">{{ t('Simple case? Solve it without an investigation') }}</button>
        </template>
        <p v-else class="mt-1 text-[13px] text-ink-2">{{ t('HR is reviewing the complaint and choosing an investigator') }}</p>
      </template>

      <!-- 2. Investigator investigates -->
      <template v-else-if="stage === 'investigate'">
        <template v-if="isInvestigator">
          <ol class="mt-2 text-[13px] text-ink-2 list-decimal ps-5 flex flex-col gap-1">
            <li>{{ t('Contact the employee and any witnesses. Use the conversation below to ask the employee questions') }}</li>
            <li>{{ t('Collect evidence and upload it under Evidence and files') }}</li>
            <li>{{ t('Record what you found under Investigation, one finding at a time') }}</li>
            <li>{{ t('Send your findings to HR') }}</li>
          </ol>
          <form class="mt-4 flex flex-col gap-2" @submit.prevent="sendFindings">
            <input v-model="form.summary" class="input" maxlength="2000" :placeholder="t('Short summary for HR, optional')" :aria-label="t('Summary for HR')" />
            <div class="flex flex-wrap items-center gap-3">
              <button class="btn-primary" :disabled="busy || !findings">{{ t('Send findings to HR') }}</button>
              <span class="text-[13px] text-ink-3">{{ findings ? t('{n} findings recorded', { n: findings }) : t('Record at least one finding first') }}</span>
            </div>
          </form>
        </template>
        <p v-else class="mt-1 text-[13px] text-ink-2">
          {{ t('{name} is investigating. {n} findings recorded so far', { name: c.assignee_name ?? t('The investigator'), n: findings }) }}
        </p>
      </template>

      <!-- 3. HR decides the outcome and gets it fixed -->
      <template v-else-if="stage === 'decide' || direct">
        <template v-if="isHr">
          <p class="mt-1 text-[13px] text-ink-2">
            {{ direct ? t('Write what you did to solve it, or save an action plan') : c.status === 'action_required' ? t('Action plan: {plan}', { plan: actionPlan ?? '–' }) : t('Read the findings under Investigation, then choose what happens next') }}
          </p>
          <form class="mt-3 flex flex-col gap-2" @submit.prevent="decide">
            <div class="flex flex-col gap-1.5" role="radiogroup" :aria-label="t('Outcome')">
              <label v-for="ch in choices" :key="ch.key" class="flex items-start gap-2.5 p-3 rounded-[10px] border cursor-pointer transition-colors"
                :class="form.choice === ch.key ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-raised'">
                <input v-model="form.choice" type="radio" :value="ch.key" class="mt-1 accent-accent" />
                <span><span class="block text-[14px] font-medium">{{ t(ch.label) }}</span><span class="block text-[12px] text-ink-2">{{ t(ch.hint) }}</span></span>
              </label>
            </div>
            <textarea v-model="form.text" class="textarea min-h-[88px]" maxlength="2000" required dir="auto"
              :placeholder="t(form.choice === 'back' ? 'What is missing' : form.choice === 'action' ? 'What will be done, by whom, by when' : 'What was done to fix it')"
              :aria-label="t('Details')" />
            <button class="btn-primary self-start" :disabled="busy || form.text.trim().length < minLength">
              {{ t(form.choice === 'back' ? 'Send back to investigator' : form.choice === 'action' ? 'Save action plan' : viaCompliance ? 'Send to Compliance' : 'Resolve complaint') }}
            </button>
          </form>
        </template>
        <p v-else class="mt-1 text-[13px] text-ink-2">{{ t(c.status === 'action_required' ? 'HR is getting the fix done' : 'Findings are with HR, who decide the outcome') }}</p>
      </template>

      <!-- 4. Compliance signs off high and critical outcomes -->
      <template v-else-if="stage === 'signoff'">
        <p class="mt-1 text-[13px] text-ink-2">{{ t('Outcome proposed by HR. The employee will see it') }}</p>
        <p class="mt-2 p-3 rounded-[10px] bg-raised whitespace-pre-wrap leading-[21px]" dir="auto">{{ c.signoff.note }}</p>
        <template v-if="isCompliance">
          <input v-model="form.decision" class="input mt-3" maxlength="2000" :placeholder="t('Note, required to return it')" :aria-label="t('Sign-off note')" />
          <div class="mt-3 flex flex-wrap gap-2">
            <button class="btn-primary" :disabled="busy" @click="signoff(true)">{{ t('Approve outcome') }}</button>
            <button class="btn-secondary" :disabled="busy || !form.decision.trim()" @click="signoff(false)">{{ t('Return to HR') }}</button>
          </div>
        </template>
        <p v-else class="mt-2 text-[13px] text-ink-3">{{ t('Waiting on Compliance to approve') }}</p>
      </template>

      <!-- 5. The employee checks the outcome -->
      <p v-else-if="stage === 'employee'" class="mt-1 text-[13px] text-ink-2">
        {{ t('The employee has the outcome. They can confirm it or reopen it until {date}. If they do nothing, it closes by itself', { date: fmtDate(c.dispute_until) }) }}
      </p>

      <p v-else class="mt-1 text-[13px] text-ink-2">{{ t('Closed on {date}', { date: fmtDate(c.updated_at) }) }}</p>

      <p v-if="error" class="error mt-2">{{ error }}</p>
    </div>
  </section>
</template>
