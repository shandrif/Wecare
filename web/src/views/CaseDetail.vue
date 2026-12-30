<script setup lang="ts">
// One case, one job: read it, write what you did, send it to the next team (or close it).
import { pick, t } from '../i18n'
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ArrowLeft, ArrowRight, Download, Lock, Paperclip } from 'lucide-vue-next'
import { HOLDER_LABEL, TEAM_LABEL, ageDays, api, cached, fetchCached, fmtDate, fmtDateTime, fmtSize, leaderList, session } from '../api'
import { uploadAll } from '../upload'
import RiskTick from '../components/RiskTick.vue'
const SOURCE_LABEL: Record<string, string> = { gemini: 'Classified by Gemini', claude: 'Classified by Claude', rules: 'Classified by keyword rules' }

const route = useRoute()
// Back to the list the user came from (inbox, closed, all), not always the inbox
const prev = typeof history !== 'undefined' ? (history.state?.back as string | undefined) : undefined
const backTo = prev?.startsWith('/cases') ? prev : '/cases'
const id = route.params.id as string
const c = ref<any>(cached(`/complaints/${route.params.id}`) ?? null) // shown at once if prefetched
const error = ref('')
const role = session.user!.role
const canRisk = ['compliance', 'admin'].includes(role)

const action = reactive({ note: '', to: '' })
const msg = ref('')
const riskForm = reactive({ open: false, score: 5, rationale: '' })
const busy = ref('')
const notice = ref('')

async function load() {
  try {
    const fresh = await fetchCached(`/complaints/${id}`)
    if (fresh !== c.value) c.value = fresh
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

// Every team except the one holding it; Close is offered separately
const destinations = computed(() => [
  ...Object.keys(TEAM_LABEL).filter((k) => k !== c.value?.holder),
  ...(c.value?.closing && c.value.leader_only ? ['leadership'] : []), // the CHRO gives a classified message back
])
function send() {
  const to = action.to
  const done = to !== 'close' ? t('Sent to {team}', { team: teamName(to) }) : c.value.final_close ? t('Case closed. The employee has been told') : t('Sent to {team}', { team: teamName('chro') })
  return act('send', async () => {
    await api('POST', `/complaints/${id}/handoff`, { to, note: action.note })
    action.note = ''
    action.to = ''
  }, done)
}

const sendMessage = () => act('msg', async () => {
  await api('POST', `/complaints/${id}/messages`, { body: msg.value, internal: false })
  msg.value = ''
}, t('Message sent to the employee'))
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

const teamName = (k: string) => (k === 'close' ? t('Closed') : t(HOLDER_LABEL[k] ?? k))
const employeeMessages = computed(() => c.value?.messages.filter((m: any) => !m.internal) ?? [])

onMounted(load)
</script>

<template>
  <RouterLink :to="backTo" class="btn-quiet h-8 px-2 -ms-2 mb-4"><ArrowLeft :size="16" :stroke-width="1.5" class="rtl:-scale-x-100" />{{ t('Cases') }}</RouterLink>
  <p v-if="error" class="error">{{ error }}</p>
  <div v-else-if="c" class="rise max-w-[1200px]">
    <div class="flex flex-wrap items-center gap-3">
      <RiskTick v-if="c.risk_level !== null" :level="c.risk_level" :score="c.risk_score" show-label />
      <bdi class="docket text-ink-2">{{ c.id }}</bdi>
      <span class="text-[12px] px-2 h-6 inline-flex items-center rounded-[6px] font-medium"
        :class="c.can_act ? 'bg-accent text-white' : 'bg-raised text-ink-2'">
        {{ c.holder && !['resolved', 'closed'].includes(c.status) ? t('With {team}', { team: teamName(c.holder) }) : t(c.status === 'resolved' ? 'Solved' : 'Closed') }}
      </span>
    </div>
    <h1 class="mt-3 text-[28px] leading-[34px] font-medium tracking-[-0.01em]" dir="auto">{{ c.title }}</h1>
    <div class="mt-2 text-[13px] text-ink-3">
      {{ pick(c.category_name, c.category_name_ar) }}<template v-if="c.store_code"> · {{ pick(c.store_name, c.store_name_ar) }} <bdi>{{ c.store_code }}</bdi></template> ·
      {{ t('Filed {date}, {n} days ago', { date: fmtDate(c.created_at), n: ageDays(c.created_at) }) }}
    </div>

    <div class="mt-6 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
      <div class="min-w-0 flex flex-col gap-6">
        <div v-if="c.sent_to?.length" class="flex items-start gap-2.5 rounded-[10px] bg-accent-soft px-4 py-3 text-[13px] leading-[19px] text-accent-ink">
          <Lock :size="16" :stroke-width="1.5" class="shrink-0 mt-0.5" />
          <p v-if="c.leader_only && !c.closing">{{ t('The employee sent this directly to leadership ({leaders}). Only they can see it. HR and the other teams see it only if one of them sends it on.', { leaders: leaderList(c.sent_to, t) }) }}</p>
          <p v-else>{{ t('The employee first sent this directly to {leader}', { leader: leaderList(c.sent_to, t) }) }}</p>
        </div>

        <section class="card p-5 md:p-6">
          <h2 class="text-[13px] text-ink-3">{{ t('The complaint') }}</h2>
          <p class="mt-2 whitespace-pre-wrap leading-[24px] text-[15px]" dir="auto">{{ c.description }}</p>
        </section>

        <section v-if="c.people?.length" class="card p-5 md:p-6">
          <h2 class="text-[13px] text-ink-3">{{ t('People involved in this complaint') }}</h2>
          <ul class="mt-2 flex flex-col">
            <li v-for="p in c.people" :key="p.id" class="py-2.5 border-b border-line last:border-0">
              <div class="flex flex-wrap items-baseline gap-x-2 text-[14px]">
                <span class="font-medium" dir="auto">{{ p.name }}</span>
                <span v-if="p.role" class="text-ink-2" dir="auto">{{ p.role }}</span>
                <span v-if="p.relation === 'witness'" class="meta">{{ t('Witness') }}</span>
              </div>
              <div v-if="p.other_cases.length" class="mt-1.5 rounded-[8px] bg-[#c2564a]/10 px-2.5 py-1.5 text-[13px] text-risk-high">
                <span class="font-medium">{{ t('Named in {n} other complaints', { n: p.other_cases.length }) }}</span>
                <span v-for="oc in p.other_cases" :key="oc"> · <RouterLink :to="`/cases/${oc}`" class="font-mono hover:underline">{{ oc }}</RouterLink></span>
              </div>
            </li>
          </ul>
        </section>

        <!-- The one thing to do -->
        <section v-if="c.can_act" class="card p-5 md:p-6 border-2 border-accent">
          <h2 class="text-[17px] font-medium">{{ t('Your action') }}</h2>
          <form class="mt-4 flex flex-col gap-4" @submit.prevent="send">
            <div>
              <label class="label" for="note">{{ t('1. What did you do?') }}</label>
              <textarea id="note" v-model="action.note" class="textarea min-h-[110px] mt-1.5" maxlength="4000" required dir="auto"
                :placeholder="t('For example: Spoke to the store manager, checked the schedule, payroll will fix it on the 25th')" />
            </div>
            <div>
              <span class="label">{{ t('2. Who gets it next?') }}</span>
              <div class="mt-1.5 flex flex-wrap gap-2" role="radiogroup" :aria-label="t('2. Who gets it next?')">
                <label v-for="k in destinations" :key="k" class="h-10 px-4 inline-flex items-center rounded-[10px] border cursor-pointer text-[14px] transition-colors"
                  :class="action.to === k ? 'border-accent bg-accent-soft text-accent-ink font-medium' : 'border-line-strong hover:bg-raised'">
                  <input v-model="action.to" type="radio" :value="k" class="sr-only" />{{ teamName(k) }}
                </label>
                <label class="h-10 px-4 inline-flex items-center rounded-[10px] border text-[14px] transition-colors"
                  :class="[action.to === 'close' ? 'border-accent bg-accent-soft text-accent-ink font-medium' : 'border-line-strong', c.can_close ? 'cursor-pointer hover:bg-raised' : 'opacity-50 cursor-not-allowed']">
                  <input v-model="action.to" type="radio" value="close" class="sr-only" :disabled="!c.can_close" />{{ t('Close, problem solved') }}
                </label>
              </div>
              <p v-if="!c.can_close" class="mt-1.5 text-[12px] text-ink-3">{{ t('High risk case: send it to Compliance before it is closed') }}</p>
              <p v-else-if="action.to === 'close'" class="mt-1.5 text-[12px] text-ink-3">{{ t(c.final_close ? 'The employee reads your note as the outcome' : 'It goes to the CHRO, who gives the final close') }}</p>
            </div>
            <button class="btn-primary self-start h-10 px-5" :disabled="busy === 'send' || !action.to || action.note.trim().length < 3">
              {{ action.to === 'close' && c.final_close ? t('Close case') : action.to ? t('Send to {team}', { team: teamName(action.to === 'close' ? 'chro' : action.to) }) : t('Send') }}
            </button>
          </form>
        </section>
        <section v-else class="card p-5 md:p-6 bg-raised">
          <p v-if="c.holder" class="text-[14px]">{{ t('This case is with {team}. It comes to your inbox when someone sends it to you.', { team: teamName(c.holder) }) }}</p>
          <p v-else-if="c.status === 'resolved'" class="text-[14px]">{{ t('Solved. The employee can reopen it until {date}, then it closes by itself.', { date: fmtDate(c.dispute_until) }) }}</p>
          <p v-else class="text-[14px]">{{ t('This case is closed.') }}</p>
        </section>
        <p v-if="notice" class="-mt-3 text-[13px] text-ink-2" role="status">{{ notice }}</p>

        <section class="card p-5 md:p-6">
          <h2 class="text-[15px] font-medium">{{ t('What happened so far') }}</h2>
          <ol class="mt-4 flex flex-col gap-4">
            <li v-for="a in c.actions" :key="a.id" class="flex gap-3">
              <span class="mt-1.5 size-2 rounded-full bg-accent shrink-0" />
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5 text-[13px]">
                  <span class="font-medium">{{ teamName(a.from_team) }}</span>
                  <ArrowRight :size="14" :stroke-width="1.5" class="text-ink-3 rtl:-scale-x-100" />
                  <span class="font-medium">{{ teamName(a.to_team) }}</span>
                  <span class="meta">· {{ a.author_name }} · {{ fmtDateTime(a.created_at) }}</span>
                </div>
                <p class="mt-1 whitespace-pre-wrap leading-[21px]" dir="auto">{{ a.note }}</p>
              </div>
            </li>
            <li class="flex gap-3">
              <span class="mt-1.5 size-2 rounded-full bg-ink-3 shrink-0" />
              <div class="text-[13px]"><span class="font-medium">{{ t('Employee filed the complaint') }}</span> <span class="meta">· {{ fmtDateTime(c.created_at) }}</span></div>
            </li>
          </ol>
        </section>

        <details class="card p-5 md:p-6">
          <summary class="text-[15px] font-medium cursor-pointer">{{ t('Message the employee') }} <span class="meta">({{ employeeMessages.length }})</span></summary>
          <p class="mt-1 text-[13px] text-ink-3">{{ t('Use this to ask the employee a question. They see these messages.') }}</p>
          <div class="mt-4 flex flex-col gap-3">
            <div v-for="m in employeeMessages" :key="m.id" class="rounded-[10px] px-4 py-3" :class="m.sender_role === 'reporter' ? 'bg-accent-soft' : 'border border-line'">
              <div class="flex flex-wrap items-center gap-2 text-[12px]">
                <span class="font-medium">{{ m.sender_role === 'reporter' ? (c.reporter?.name ?? t('Employee')) : m.sender_name }}</span>
                <span class="meta ms-auto">{{ fmtDateTime(m.created_at) }}</span>
              </div>
              <p class="mt-1 whitespace-pre-wrap leading-[21px]" dir="auto">{{ m.body }}</p>
            </div>
          </div>
          <form class="mt-4 flex flex-col gap-2" @submit.prevent="sendMessage">
            <textarea v-model="msg" class="textarea min-h-[72px]" maxlength="4000" :placeholder="t('Message to the employee')" :aria-label="t('Message to the employee')" dir="auto" />
            <button class="btn-secondary self-start" :disabled="busy === 'msg' || !msg.trim()">{{ t('Send message') }}</button>
          </form>
        </details>

        <details class="card p-5 md:p-6">
          <summary class="text-[15px] font-medium cursor-pointer">{{ t('Files') }} <span class="meta">({{ c.attachments.length }})</span></summary>
          <div class="mt-3 flex flex-col">
            <a v-for="f in c.attachments" :key="f.id" :href="`/api/complaints/${id}/attachments/${f.id}`"
              class="h-10 px-2 -mx-2 rounded-[8px] flex items-center gap-2.5 text-[13px] hover:bg-raised transition-colors">
              <Paperclip :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0" />
              <bdi class="truncate">{{ f.filename }}</bdi>
              <span class="text-ink-3 whitespace-nowrap">{{ t(f.internal ? 'Staff only' : 'From reporter') }}</span>
              <span class="meta ms-auto whitespace-nowrap">{{ fmtSize(f.size) }}</span>
              <Download :size="16" :stroke-width="1.5" class="text-ink-3 shrink-0" />
            </a>
          </div>
          <label class="btn-secondary h-9 mt-3 cursor-pointer">
            <Paperclip :size="16" :stroke-width="1.5" />{{ t('Add a file') }}
            <input type="file" class="sr-only" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4" multiple @change="upload" />
          </label>
        </details>
      </div>

      <aside class="flex flex-col gap-4">
        <section class="card p-5">
          <h2 class="text-[14px] font-medium">{{ t('Employee and store') }}</h2>
          <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt class="text-ink-3">{{ t('Name') }}</dt><dd dir="auto" class="text-start"><template v-if="c.reporter?.name">{{ c.reporter.name }}</template><span v-else class="text-ink-3">{{ t('Not given') }}</span></dd>
            <dt class="text-ink-3">{{ t('Employee ID') }}</dt><dd><bdi v-if="c.reporter?.employee_no" class="font-mono">{{ c.reporter.employee_no }}</bdi><span v-else class="text-ink-3">{{ t('Not given') }}</span></dd>
            <dt class="text-ink-3">{{ t('Mobile') }}</dt>
            <dd><a v-if="c.reporter?.phone" :href="`tel:${c.reporter.phone.replace(/[^+0-9]/g, '')}`" class="font-mono text-accent-ink hover:underline" dir="ltr">{{ c.reporter.phone }}</a><span v-else class="text-ink-3">{{ t('Not given') }}</span></dd>
            <template v-if="c.reporter?.email"><dt class="text-ink-3">{{ t('Email') }}</dt><dd><bdi>{{ c.reporter.email }}</bdi></dd></template>
            <dt class="text-ink-3">{{ t('Store') }}</dt>
            <dd><template v-if="c.store_code">{{ pick(c.store_name, c.store_name_ar) }} <bdi class="meta">{{ c.store_code }}</bdi> · {{ t(c.store_city) }}</template><template v-else>–</template></dd>
            <template v-if="c.store_code">
              <dt class="text-ink-3">{{ t('Area manager') }}</dt><dd>{{ c.area_manager }}</dd>
              <dt class="text-ink-3">{{ t('Regional ops manager') }}</dt><dd>{{ c.regional_manager }}</dd>
            </template>
          </dl>
          <p class="mt-3 text-[12px] text-ink-3">{{ t('Confidential. Use it to contact the employee, and never share it with their store or managers.') }}</p>
        </section>

        <section v-if="c.analysis && role !== 'investigator'" class="card p-5">
          <div class="flex items-center justify-between">
            <h2 class="text-[14px] font-medium">{{ t('AI suggestion') }}</h2>
            <button class="btn-quiet h-7 px-2 text-[12px]" :disabled="busy === 'reanalyze'" @click="reanalyze">{{ t('Rerun') }}</button>
          </div>
          <p v-if="c.analysis.summary" class="mt-2 text-[13px] leading-[19px]" dir="auto">{{ c.analysis.summary }}</p>
          <div v-if="c.analysis.legal_basis?.length" class="mt-3">
            <h3 class="text-[12px] text-ink-3">{{ t('Falls under') }}</h3>
            <ul class="mt-1 flex flex-col gap-1.5">
              <li v-for="b in c.analysis.legal_basis" :key="b.reference" class="text-[13px]" dir="auto"><span class="font-medium">{{ b.reference }}</span> · <span class="text-ink-2">{{ b.reason }}</span></li>
            </ul>
          </div>
          <p class="meta mt-3">{{ t(SOURCE_LABEL[c.analysis.source] ?? 'Classified by keyword rules') }}</p>

          <div class="mt-4 pt-4 border-t border-line">
            <div class="flex items-center justify-between text-[13px]">
              <span>{{ t('Risk') }}: <span class="font-mono tabular-nums" dir="ltr">{{ c.risk_score ?? '–' }}/10</span></span>
              <button v-if="canRisk && !riskForm.open" class="btn-quiet h-7 px-2 text-[12px]" @click="riskForm.open = true">{{ t('Adjust') }}</button>
            </div>
            <form v-if="riskForm.open" class="mt-3 flex flex-col gap-2" @submit.prevent="saveRisk">
              <label class="label" for="score">{{ t('Score:') }} <span class="font-mono">{{ riskForm.score }}</span></label>
              <input id="score" v-model.number="riskForm.score" type="range" min="1" max="10" class="accent-accent" />
              <textarea v-model="riskForm.rationale" class="textarea min-h-[64px]" :placeholder="t('Why this score')" required minlength="5" :aria-label="t('Rationale')" />
              <div class="flex gap-2">
                <button class="btn-primary" :disabled="busy === 'risk'">{{ t('Save') }}</button>
                <button type="button" class="btn-quiet" @click="riskForm.open = false">{{ t('Cancel') }}</button>
              </div>
            </form>
          </div>
        </section>

        <details v-if="c.analysis?.investigation_steps?.length" class="card p-5">
          <summary class="text-[14px] font-medium cursor-pointer">{{ t('Suggested steps') }}</summary>
          <ol class="mt-3 flex flex-col gap-1.5 text-[13px] list-decimal ps-5">
            <li v-for="s in c.analysis.investigation_steps" :key="s" dir="auto">{{ s }}</li>
          </ol>
          <h3 class="mt-4 text-[13px] font-medium">{{ t('Documents to collect') }}</h3>
          <ul class="mt-1.5 flex flex-col gap-1 text-[13px] list-disc ps-5">
            <li v-for="d in c.analysis.required_documents" :key="d" dir="auto">{{ d }}</li>
          </ul>
        </details>

        <details v-if="c.topics.length" class="card p-5">
          <summary class="text-[14px] font-medium cursor-pointer">{{ t('Labor law mapping') }}</summary>
          <div v-for="tp in c.topics" :key="tp.slug" class="mt-3">
            <div class="text-[13px] font-medium">{{ pick(tp.topic_name, tp.topic_name_ar) }}</div>
            <p class="mt-1 text-[13px] text-ink-2" dir="auto">{{ tp.summary }}</p>
            <p v-if="tp.legal_reference" class="mt-1 text-[12px] text-ink-3" dir="auto">{{ tp.legal_reference }}</p>
          </div>
        </details>
      </aside>
    </div>
  </div>
</template>
