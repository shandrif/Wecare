<script setup lang="ts">
import { pick, t, ts, intlLocale } from '../i18n'
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowLeft, Download, Lock, Paperclip, RefreshCw } from 'lucide-vue-next'
import { SENDER_LABEL, STATUS_LABEL, WAITING_LABEL, ageDays, api, fmtDate, fmtDateTime, fmtSize, session } from '../api'
import { uploadAll } from '../upload'
import RiskTick from '../components/RiskTick.vue'
import StatusPill from '../components/StatusPill.vue'
const SOURCE_LABEL: Record<string, string> = { gemini: 'Classified by Gemini', claude: 'Classified by Claude', rules: 'Classified by keyword rules' }

const route = useRoute()
const id = route.params.id as string
const c = ref<any>(null)
const error = ref('')
const role = session.user!.role
const canManage = ['hr', 'compliance', 'admin'].includes(role)
const canAssign = ['hr', 'admin'].includes(role)
const canRisk = ['compliance', 'admin'].includes(role)
const canSignoff = ['compliance', 'admin'].includes(role)

const investigators = ref<{ id: number; name: string }[]>([])
const msg = reactive({ body: '', internal: false })
const finding = reactive({ body: '', kind: 'finding' })
const statusForm = reactive({ status: '', note: '' })
const riskForm = reactive({ open: false, score: 5, rationale: '' })
const busy = ref('')
const notice = ref('')

async function load() {
  try {
    c.value = await api('GET', `/complaints/${id}`)
    statusForm.status = c.value.status
    riskForm.score = c.value.risk_score ?? 5
  } catch (e) {
    error.value = (e as Error).message
  }
}

async function act(label: string, fn: () => Promise<unknown>, success?: string) {
  busy.value = label
  notice.value = ''
  try {
    await fn()
    await load()
    if (success) notice.value = success
  } catch (e) {
    notice.value = (e as Error).message
  } finally {
    busy.value = ''
  }
}

const sendMessage = () => act('msg', async () => {
  await api('POST', `/complaints/${id}/messages`, msg)
  msg.body = ''
})
const addFinding = () => act('finding', async () => {
  await api('POST', `/complaints/${id}/investigations`, finding)
  finding.body = ''
})
const saveStatus = () => act('status', async () => {
  await api('PATCH', `/complaints/${id}/status`, { status: statusForm.status, note: statusForm.note || undefined })
  statusForm.note = ''
}, t('Status updated'))
const assign = (e: Event) => act('assign', () => api('PATCH', `/complaints/${id}/assign`, { investigator_id: Number((e.target as HTMLSelectElement).value) }), t('Investigator assigned'))
const saveRisk = () => act('risk', async () => {
  await api('POST', `/complaints/${id}/risk`, { score: riskForm.score, rationale: riskForm.rationale })
  riskForm.open = false
  riskForm.rationale = ''
}, t('Risk updated'))
const reanalyze = () => act('reanalyze', () => api('POST', `/complaints/${id}/reanalyze`), t('Analysis refreshed'))
async function upload(e: Event) {
  const input = e.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  await act('upload', async () => {
    const failed = await uploadAll(`/complaints/${id}/attachments`, files)
    if (failed.length) throw new Error(failed.join('. '))
  })
}
const handoff = reactive({ note: '', status: 'resolved', decision: '', summary: '', back: '' })
const sendFindings = () => act('handoff', async () => {
  await api('POST', `/complaints/${id}/send-findings`, { note: handoff.summary || undefined })
  handoff.summary = ''
}, t('Findings sent to HR'))
const sendBack = () => act('handoff', async () => {
  await api('POST', `/complaints/${id}/send-back`, { note: handoff.back })
  handoff.back = ''
}, t('Sent back to the investigator'))
const requestSignoff = () => act('handoff', async () => {
  await api('POST', `/complaints/${id}/signoff`, { status: handoff.status, note: handoff.note })
  handoff.note = ''
}, t('Sent to Compliance for sign-off'))
const decide = (approve: boolean) => act('handoff', async () => {
  await api('POST', `/complaints/${id}/signoff/decide`, { approve, note: handoff.decision || undefined })
  handoff.decision = ''
}, t(approve ? 'Signed off' : 'Returned to HR'))
const underInvestigation = computed(() => c.value && ['assigned', 'investigation'].includes(c.value.status))
const finished = computed(() => c.value && ['resolved', 'closed'].includes(c.value.status))
// HR finishes low and medium cases alone; high and critical go through Compliance
const hrMustAsk = computed(() => role === 'hr' && c.value?.needs_signoff && !c.value?.signed_off_at)
const docs = ref<Record<string, boolean>>({})
const stepsDone = ref<Record<string, boolean>>({})
const nextStatuses = computed(() => Object.entries(STATUS_LABEL)
  .filter(([s]) => !hrMustAsk.value || s === c.value?.status || !['resolved', 'closed'].includes(s)))

onMounted(async () => {
  await load()
  if (canAssign) investigators.value = (await api('GET', '/staff?role=investigator')).users
})
</script>

<template>
  <RouterLink to="/cases" class="btn-quiet h-8 px-2 -ms-2 mb-4"><ArrowLeft :size="16" :stroke-width="1.5" class="rtl:-scale-x-100" />{{ t('Cases') }}</RouterLink>
  <p v-if="error" class="error">{{ error }}</p>
  <div v-else-if="c" class="rise">
    <div class="flex flex-wrap items-center gap-3">
      <RiskTick v-if="c.risk_level !== null || role !== 'investigator'" :level="c.risk_level" :score="c.risk_score" show-label />
      <bdi class="docket text-ink-2">{{ c.id }}</bdi>
      <StatusPill :status="c.status" />
      <span v-if="c.waiting_on" class="text-[12px] px-2 h-6 inline-flex items-center rounded-[6px]"
        :class="c.waiting_on === role ? 'bg-accent-soft text-accent-ink font-medium' : 'text-ink-2 border border-line-strong'">
        {{ t('Waiting on {who}', { who: t(WAITING_LABEL[c.waiting_on]) }) }}
      </span>
      <span v-if="c.escalated_to" class="text-[12px] text-ink-2 px-2 h-6 inline-flex items-center rounded-[6px] border border-line-strong">
        {{ t('Escalated {date}', { date: fmtDate(c.escalated_at) }) }}
      </span>
    </div>
    <h1 class="mt-3 text-[28px] leading-[34px] font-medium tracking-[-0.01em]" dir="auto">{{ c.title }}</h1>
    <div class="mt-2 text-[13px] text-ink-3">
      {{ pick(c.category_name, c.category_name_ar) }}<template v-if="c.store_code"> · {{ pick(c.store_name, c.store_name_ar) }} <bdi>{{ c.store_code }}</bdi></template> ·
      {{ t('Filed {date}, {n} days ago', { date: fmtDate(c.created_at), n: ageDays(c.created_at) }) }}
    </div>
    <p v-if="notice" class="mt-3 text-[13px] text-ink-2" role="status">{{ notice }}</p>

    <!-- What happens next, for whoever holds the case -->
    <section v-if="c.signoff && canSignoff" class="card mt-6 p-5 border-accent">
      <h2 class="text-[15px] font-medium">{{ t('Sign-off needed') }}</h2>
      <p class="mt-1 text-[13px] text-ink-2">{{ t('HR proposes to mark this case {status}. The employee will see this outcome', { status: t(STATUS_LABEL[c.signoff.status]) }) }}</p>
      <p class="mt-3 whitespace-pre-wrap leading-[21px]" dir="auto">{{ c.signoff.note }}</p>
      <input v-model="handoff.decision" class="input mt-4" maxlength="2000" :placeholder="t('Note, required to return it')" :aria-label="t('Sign-off note')" />
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn-primary" :disabled="busy === 'handoff'" @click="decide(true)">{{ t('Approve outcome') }}</button>
        <button class="btn-secondary" :disabled="busy === 'handoff' || !handoff.decision.trim()" @click="decide(false)">{{ t('Return to HR') }}</button>
      </div>
    </section>
    <p v-else-if="c.signoff" class="mt-6 text-[13px] text-ink-2">{{ t('Waiting on Compliance to sign off the outcome: {note}', { note: c.signoff.note }) }}</p>
    <p v-if="c.dispute_until" class="mt-6 text-[13px] text-ink-2">{{ t('The employee can dispute this until {date}. If they do not, it closes by itself', { date: fmtDate(c.dispute_until) }) }}</p>

    <div class="mt-8 grid xl:grid-cols-[minmax(0,1fr)_380px] gap-6">
      <div class="min-w-0 flex flex-col gap-6">
        <section class="card p-5 md:p-6">
          <h2 class="text-[15px] font-medium">{{ t('Complaint') }}</h2>
          <p class="mt-3 whitespace-pre-wrap leading-[22px] text-ink-2" dir="auto">{{ c.description }}</p>
        </section>

        <section class="card p-5 md:p-6">
          <h2 class="text-[15px] font-medium">{{ t('Conversation') }}</h2>
          <p class="mt-1 text-[13px] text-ink-3">{{ t('The reporter sees messages. Internal notes stay with staff.') }}</p>
          <div class="mt-4 flex flex-col gap-3">
            <p v-if="!c.messages.length" class="text-[13px] text-ink-3">{{ t('No messages yet') }}</p>
            <div v-for="m in c.messages" :key="m.id" class="rounded-[10px] px-4 py-3"
              :class="m.internal ? 'bg-raised border border-dashed border-line-strong' : m.sender_role === 'reporter' ? 'bg-accent-soft' : 'border border-line'">
              <div class="flex flex-wrap items-center gap-2 text-[12px]">
                <Lock v-if="m.internal" :size="12" :stroke-width="1.5" class="text-ink-3" />
                <span class="font-medium">{{ m.sender_role === 'reporter' ? (c.reporter?.name ?? t('Reporter')) : m.sender_name }}</span>
                <span class="text-ink-3">{{ t(m.internal ? 'Internal note' : SENDER_LABEL[m.sender_role]) }}</span>
                <span class="meta ms-auto">{{ fmtDateTime(m.created_at) }}</span>
              </div>
              <p class="mt-1 whitespace-pre-wrap leading-[21px]" dir="auto">{{ m.body }}</p>
            </div>
          </div>
          <form class="mt-4 flex flex-col gap-2" @submit.prevent="sendMessage">
            <textarea v-model="msg.body" class="textarea min-h-[88px]" maxlength="4000" required
              :placeholder="t(msg.internal ? 'Internal note for staff' : 'Message to the reporter')" :aria-label="t('Message')" />
            <div class="flex items-center justify-between gap-3">
              <div class="inline-flex p-0.5 rounded-[8px] bg-raised text-[13px]" role="radiogroup" :aria-label="t('Who sees this')">
                <button type="button" role="radio" :aria-checked="!msg.internal" class="h-7 px-3 rounded-[6px] transition-colors" :class="!msg.internal ? 'bg-card shadow-[0_1px_2px_rgba(0,0,0,0.08)] text-ink' : 'text-ink-2'" @click="msg.internal = false">{{ t('To reporter') }}</button>
                <button type="button" role="radio" :aria-checked="msg.internal" class="h-7 px-3 rounded-[6px] transition-colors" :class="msg.internal ? 'bg-card shadow-[0_1px_2px_rgba(0,0,0,0.08)] text-ink' : 'text-ink-2'" @click="msg.internal = true">{{ t('Internal note') }}</button>
              </div>
              <button class="btn-primary" :disabled="busy === 'msg' || !msg.body.trim()">{{ t(msg.internal ? 'Add note' : 'Send') }}</button>
            </div>
          </form>
        </section>

        <section class="card p-5 md:p-6">
          <h2 class="text-[15px] font-medium">{{ t('Investigation') }}</h2>
          <div class="mt-4 flex flex-col gap-3">
            <p v-if="!c.investigations.length" class="text-[13px] text-ink-3">{{ t('No findings recorded yet') }}</p>
            <div v-for="f in c.investigations" :key="f.id" class="border-s-2 ps-4 py-1" :class="f.kind === 'finding' ? 'border-accent' : 'border-line-strong'">
              <div class="flex flex-wrap gap-2 text-[12px]">
                <span class="font-medium">{{ t(f.kind === 'finding' ? 'Finding' : 'Note') }}</span>
                <span class="text-ink-3">{{ f.author_name }}</span>
                <span class="meta ms-auto">{{ fmtDateTime(f.created_at) }}</span>
              </div>
              <p class="mt-1 whitespace-pre-wrap leading-[21px]" dir="auto">{{ f.body }}</p>
            </div>
          </div>
          <form class="mt-4 flex flex-col gap-2" @submit.prevent="addFinding">
            <textarea v-model="finding.body" class="textarea min-h-[88px]" maxlength="8000" required :placeholder="t('What did you find or do')" :aria-label="t('Finding or note')" />
            <div class="flex items-center justify-between gap-3">
              <select v-model="finding.kind" class="input w-auto" :aria-label="t('Type')">
                <option value="finding">{{ t('Finding') }}</option>
                <option value="note">{{ t('Investigation note') }}</option>
              </select>
              <button class="btn-primary" :disabled="busy === 'finding' || !finding.body.trim()">{{ t('Record') }}</button>
            </div>
          </form>
          <div v-if="underInvestigation && ['investigator', 'admin'].includes(role)" class="mt-5 pt-4 border-t border-line">
            <p v-if="c.findings_sent_at" class="text-[13px] text-ink-2">{{ t('Findings sent to HR on {date}. HR decides the outcome', { date: fmtDate(c.findings_sent_at) }) }}</p>
            <form v-else class="flex flex-col gap-2" @submit.prevent="sendFindings">
              <p class="text-[13px] text-ink-2">{{ t('Done investigating? Send your findings to HR. They decide the outcome and tell the employee') }}</p>
              <input v-model="handoff.summary" class="input" maxlength="2000" :placeholder="t('Short summary for HR, optional')" :aria-label="t('Summary for HR')" />
              <button class="btn-primary self-start" :disabled="busy === 'handoff' || !c.investigations.some((f: any) => f.kind === 'finding')">{{ t('Send findings to HR') }}</button>
            </form>
          </div>
        </section>

        <section class="card p-5 md:p-6">
          <div class="flex items-center justify-between">
            <h2 class="text-[15px] font-medium">{{ t('Evidence and files') }}</h2>
            <label class="btn-secondary h-8 cursor-pointer">
              <Paperclip :size="16" :stroke-width="1.5" />{{ t('Add investigation file') }}
              <input type="file" class="sr-only" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4" multiple @change="upload" />
            </label>
          </div>
          <p v-if="!c.attachments.length" class="mt-4 text-[13px] text-ink-3">{{ t('No files') }}</p>
          <div class="mt-3 flex flex-col">
            <a v-for="f in c.attachments" :key="f.id" :href="`/api/complaints/${id}/attachments/${f.id}`"
              class="h-10 px-2 -mx-2 rounded-[8px] flex items-center gap-2.5 text-[13px] hover:bg-raised transition-colors">
              <Paperclip :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0" />
              <bdi class="truncate">{{ f.filename }}</bdi>
              <span class="text-ink-3 whitespace-nowrap">{{ t(f.internal ? 'Staff only' : 'From reporter') }}</span>
              <span class="meta ms-auto whitespace-nowrap">{{ fmtSize(f.size) }} · {{ fmtDate(f.created_at) }}</span>
              <Download :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0" />
            </a>
          </div>
        </section>
      </div>

      <aside class="flex flex-col gap-4">
        <section class="card p-5">
          <h2 class="text-[14px] font-medium">{{ t('Reporter and store') }}</h2>
          <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt class="text-ink-3">{{ t('Name') }}</dt><dd dir="auto" class="text-start">{{ c.reporter?.name ?? '–' }}</dd>
            <dt class="text-ink-3">{{ t('Employee ID') }}</dt><dd><bdi class="font-mono">{{ c.reporter?.employee_no ?? '–' }}</bdi></dd>
            <template v-if="c.reporter?.email"><dt class="text-ink-3">{{ t('Email') }}</dt><dd><bdi>{{ c.reporter.email }}</bdi></dd></template>
            <dt class="text-ink-3">{{ t('Store') }}</dt>
            <dd><template v-if="c.store_code">{{ pick(c.store_name, c.store_name_ar) }} <bdi class="meta">{{ c.store_code }}</bdi> · {{ t(c.store_city) }}</template><template v-else>–</template></dd>
            <template v-if="c.store_code">
              <dt class="text-ink-3">{{ t('Area manager') }}</dt><dd><RouterLink :to="{ path: '/cases', query: { am: c.area_manager } }" class="hover:text-accent-ink">{{ c.area_manager }}</RouterLink></dd>
              <dt class="text-ink-3">{{ t('Regional ops manager') }}</dt><dd><RouterLink :to="{ path: '/cases', query: { rom: c.regional_manager } }" class="hover:text-accent-ink">{{ c.regional_manager }}</RouterLink></dd>
            </template>
            <dt class="text-ink-3">{{ t('Department') }}</dt><dd>{{ pick(c.department_name, c.department_name_ar) || t('No department') }}</dd>
          </dl>
          <p class="mt-3 text-[12px] text-ink-3">{{ t('Confidential. Use it to contact the employee, and never share it with their store or managers.') }}</p>
        </section>
        <section v-if="canManage" class="card p-5">
          <h2 class="text-[14px] font-medium">{{ t('Case actions') }}</h2>
          <form class="mt-3 flex flex-col gap-2" @submit.prevent="saveStatus">
            <label class="label" for="status">{{ t('Status') }}</label>
            <select id="status" v-model="statusForm.status" class="input">
              <option v-for="[s, label] in nextStatuses" :key="s" :value="s">{{ t(label) }}</option>
            </select>
            <input v-model="statusForm.note" class="input" maxlength="2000" :placeholder="t('Note for the reporter, optional')" :aria-label="t('Status note')" />
            <button class="btn-secondary self-start" :disabled="busy === 'status' || statusForm.status === c.status">{{ t('Update status') }}</button>
          </form>
          <form v-if="canAssign && c.findings_sent_at && underInvestigation && !c.signoff" class="mt-5 pt-4 border-t border-line flex flex-col gap-2" @submit.prevent="sendBack">
            <p class="text-[13px] text-ink-2">{{ t('Findings received. Decide the outcome above, or send it back if something is missing') }}</p>
            <input v-model="handoff.back" class="input" maxlength="2000" required :placeholder="t('What is missing')" :aria-label="t('What is missing')" />
            <button class="btn-secondary self-start" :disabled="busy === 'handoff' || handoff.back.trim().length < 3">{{ t('Send back to investigator') }}</button>
          </form>
          <form v-if="canAssign && c.needs_signoff && !c.signed_off_at && !c.signoff && !finished" class="mt-5 pt-4 border-t border-line flex flex-col gap-2" @submit.prevent="requestSignoff">
            <p class="text-[13px] text-ink-2">{{ t('This is a {level} risk case. Compliance signs off the outcome before it is resolved or closed', { level: t(c.risk_level === 'critical' ? 'Critical' : 'High').toLowerCase() }) }}</p>
            <select v-model="handoff.status" class="input" :aria-label="t('Proposed status')">
              <option value="resolved">{{ t('Resolved') }}</option>
              <option value="closed">{{ t('Closed') }}</option>
            </select>
            <textarea v-model="handoff.note" class="textarea min-h-[72px]" maxlength="2000" required :placeholder="t('Outcome for the employee')" :aria-label="t('Outcome for the employee')" />
            <button class="btn-primary self-start" :disabled="busy === 'handoff' || handoff.note.trim().length < 5">{{ t('Send to Compliance') }}</button>
          </form>
          <div v-if="canAssign" class="mt-5 pt-4 border-t border-line">
            <label class="label" for="assignee">{{ t('Investigator') }}</label>
            <select id="assignee" class="input" :value="c.assigned_to ?? ''" @change="assign">
              <option value="" disabled>{{ t('Choose an investigator') }}</option>
              <option v-for="u in investigators" :key="u.id" :value="u.id">{{ u.name }}</option>
            </select>
            <p v-if="!investigators.length" class="mt-1.5 text-[12px] text-ink-3">{{ t('No investigators yet. An admin can add them under Users.') }}</p>
          </div>
          <div v-else class="mt-4 text-[13px] text-ink-2">{{ t('Investigator: {name}', { name: c.assignee_name ?? t('Unassigned') }) }}</div>
        </section>

        <section v-if="role !== 'investigator'" class="card p-5">
          <div class="flex items-center justify-between">
            <h2 class="text-[14px] font-medium">{{ t('Risk assessment') }}</h2>
            <button v-if="canRisk && !riskForm.open" class="btn-quiet h-7 px-2 text-[13px]" @click="riskForm.open = true">{{ t('Adjust') }}</button>
          </div>
          <div v-if="c.risk_history.length" class="mt-3">
            <div class="flex items-baseline gap-2">
              <span class="text-[28px] leading-none font-medium tabular-nums">{{ c.risk_score }}</span>
              <span class="text-ink-3"><span dir="ltr">/ 10</span> · {{ t(c.risk_level[0].toUpperCase() + c.risk_level.slice(1)) }}</span>
            </div>
            <p class="mt-2 text-[13px] leading-[19px] text-ink-2" dir="auto">{{ c.risk_history[0].rationale }}</p>
            <p class="meta mt-1">{{ c.risk_history[0].assessed_by_name ?? t('Compliance engine') }} · {{ fmtDateTime(c.risk_history[0].created_at) }}</p>
            <details v-if="c.risk_history.length > 1" class="mt-3 text-[13px]">
              <summary class="cursor-pointer text-ink-2">{{ t('Earlier assessments') }}</summary>
              <div v-for="(r, i) in c.risk_history.slice(1)" :key="i" class="mt-2 text-ink-2">
                <span class="font-mono tabular-nums" dir="ltr">{{ r.score }}/10</span> · {{ r.assessed_by_name ?? t('Engine') }} · {{ fmtDate(r.created_at) }}
              </div>
            </details>
          </div>
          <p v-else class="mt-3 text-[13px] text-ink-3">{{ t('Scoring in progress') }}</p>
          <form v-if="riskForm.open" class="mt-4 pt-4 border-t border-line flex flex-col gap-2" @submit.prevent="saveRisk">
            <label class="label" for="score">{{ t('Score:') }} <span class="font-mono">{{ riskForm.score }}</span></label>
            <input id="score" v-model.number="riskForm.score" type="range" min="1" max="10" class="accent-accent" />
            <textarea v-model="riskForm.rationale" class="textarea min-h-[72px]" :placeholder="t('Why this score')" required minlength="5" :aria-label="t('Rationale')" />
            <div class="flex gap-2">
              <button class="btn-primary" :disabled="busy === 'risk'">{{ t('Save') }}</button>
              <button type="button" class="btn-quiet" @click="riskForm.open = false">{{ t('Cancel') }}</button>
            </div>
          </form>
        </section>

        <section v-if="c.analysis" class="card p-5">
          <div class="flex items-center justify-between">
            <h2 class="text-[14px] font-medium">{{ t(role === 'investigator' ? 'Investigation guidance' : 'Compliance analysis') }}</h2>
            <button v-if="canManage" class="btn-quiet h-7 px-2 text-[13px]" :disabled="busy === 'reanalyze'" @click="reanalyze">
              <RefreshCw :size="14" :stroke-width="1.5" />{{ t('Rerun') }}
            </button>
          </div>
          <p class="meta mt-1">{{ t(SOURCE_LABEL[c.analysis.source] ?? 'Classified by keyword rules') }}</p>
          <template v-if="c.analysis.summary">
            <p class="mt-3 text-[13px] leading-[19px]" dir="auto">{{ c.analysis.summary }}</p>
            <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px]">
              <dt class="text-ink-3">{{ t('Route to') }}</dt><dd>{{ ts(c.analysis.suggested_department) }}</dd>
              <dt class="text-ink-3">{{ t('Escalation') }}</dt><dd>{{ ts(c.analysis.escalation) }}</dd>
            </dl>
            <div v-if="c.analysis.concerns.length" class="mt-3 flex flex-wrap gap-1.5">
              <span v-for="x in c.analysis.concerns" :key="x" class="h-6 px-2 inline-flex items-center rounded-[6px] bg-raised text-[12px] text-ink-2" dir="auto">{{ x }}</span>
            </div>
          </template>
          <h3 class="mt-5 text-[13px] font-medium">{{ t('Documents to collect') }}</h3>
          <ul class="mt-2 flex flex-col gap-1">
            <li v-for="d in c.analysis.required_documents" :key="d">
              <label class="flex items-start gap-2 text-[13px] cursor-pointer">
                <input v-model="docs[d]" type="checkbox" class="mt-0.5 accent-accent" />
                <span :class="docs[d] ? 'line-through text-ink-3' : ''" dir="auto">{{ d }}</span>
              </label>
            </li>
          </ul>
          <h3 class="mt-5 text-[13px] font-medium">{{ t('Suggested steps') }}</h3>
          <ol class="mt-2 flex flex-col gap-1">
            <li v-for="(s, i) in c.analysis.investigation_steps" :key="s">
              <label class="flex items-start gap-2 text-[13px] cursor-pointer">
                <input v-model="stepsDone[s]" type="checkbox" class="mt-0.5 accent-accent" />
                <span :class="stepsDone[s] ? 'line-through text-ink-3' : ''" dir="auto"><span class="meta me-1">{{ Number(i) + 1 }}</span>{{ s }}</span>
              </label>
            </li>
          </ol>
          <p class="mt-3 text-[12px] text-ink-3">{{ t('Checklists are a working aid and are not saved. Record what you did under Investigation.') }}</p>
        </section>

        <section v-if="c.topics.length" class="card p-5">
          <h2 class="text-[14px] font-medium">{{ t('Labor law mapping') }}</h2>
          <div v-if="c.analysis?.legal_basis?.length" class="mt-3 pb-3 mb-1 border-b border-line">
            <h3 class="text-[12px] text-ink-3">{{ t('Falls under') }}</h3>
            <ul class="mt-1.5 flex flex-col gap-2">
              <li v-for="b in c.analysis.legal_basis" :key="b.reference">
                <div class="text-[13px] font-medium" dir="auto">{{ b.reference }}</div>
                <p class="text-[12px] text-ink-2" dir="auto">{{ b.reason }}</p>
              </li>
            </ul>
          </div>
          <div v-for="tp in c.topics" :key="tp.slug" class="mt-3 pt-3 border-t border-line first-of-type:border-t-0 first-of-type:pt-0">
            <div class="flex items-center gap-2">
              <RiskTick :level="tp.risk_level" />
              <span class="text-[13px] font-medium">{{ pick(tp.topic_name, tp.topic_name_ar) }}</span>
            </div>
            <p class="mt-1 text-[13px] text-ink-2" dir="auto">{{ tp.summary }}</p>
            <p v-if="tp.legal_reference" class="mt-1.5 text-[12px] text-ink-3" dir="auto">{{ tp.legal_reference }}</p>
          </div>
          <p v-if="c.topics[0].legal_reference !== undefined" class="mt-4 text-[12px] text-ink-3">{{ t('References are a starting point for review, not legal advice. Confirm them against the current official text.') }}</p>
        </section>

        <section class="card p-5">
          <h2 class="text-[14px] font-medium">{{ t('Timeline') }}</h2>
          <ol class="mt-4 relative border-s border-line ms-1">
            <li v-for="(e, i) in c.events" :key="i" class="ps-4 pb-3 last:pb-0 relative">
              <span class="absolute -start-[4px] top-[6px] size-[7px] rounded-full" :class="e.visible ? 'bg-ink-3' : 'bg-card border border-ink-3'" />
              <div class="text-[13px]">{{ e.status ? t(STATUS_LABEL[e.status]) : ts(e.note) }}</div>
              <div v-if="e.status && e.note && e.note !== STATUS_LABEL[e.status]" class="text-[12px] text-ink-2">{{ ts(e.note) }}</div>
              <div class="meta">{{ fmtDateTime(e.created_at) }}<template v-if="!e.visible"> · {{ t('staff only') }}</template></div>
            </li>
          </ol>
        </section>

      </aside>
    </div>
  </div>
</template>
