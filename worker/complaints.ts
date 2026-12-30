import { Hono } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { analyze } from './engine'
import { requireRole, requireUser } from './auth'
import {
  type AppEnv, type Ctx, type Env, type Role, type Status, type User, HttpError, OPEN_STATUSES, STAFF_ROLES, STATUSES,
  actorOf, addEvent, audit, clientKey, newComplaintId, newToken, notify, rateLimit,
  employeeKey, nameKey, riskLevel, str, usersWithRole,
} from './lib'

// ---------- shared ----------

interface ComplaintRow {
  id: string; title: string; description: string; category: string; department_id: number | null
  anonymous: number; reporter_id: number | null; pin_hash: string | null; status: Status
  risk_level: string | null; risk_score: number | null; assigned_to: number | null
  escalated_to: string | null; escalated_at: string | null; reopen_count: number
  created_at: string; updated_at: string; resolved_at: string | null
  store_id: number | null; reporter_name: string | null; reporter_employee_no: string | null; reporter_phone: string | null
  holder: Team | null
  direct_to: number | null; leader_only: number
  closing_from: string | null
}

// Days the employee has to dispute a resolved complaint before it closes by itself.
export const DISPUTE_DAYS = 7

// The teams a case moves between. Each open case is with exactly one of them.
export const TEAMS = ['hr', 'investigator', 'compliance'] as const
export type Team = (typeof TEAMS)[number]
type Holder = Team | 'leadership' | 'chro'
const TEAM_NAME: Record<Holder, string> = { hr: 'HR', investigator: 'Investigation', compliance: 'Compliance', leadership: 'Leadership', chro: 'CHRO' }
// These always go straight to senior leadership, never to HR as a normal complaint
const DIRECT_TOPICS = ['theft', 'sexual-harassment']
// What the employee sees while their complaint is with each team
const TEAM_STATUS: Record<Team, Status> = { hr: 'under_review', investigator: 'investigation', compliance: 'under_review' }

// High and critical cases can only be closed by Compliance
const closeNeedsCompliance = (c: ComplaintRow) => c.risk_level === 'high' || c.risk_level === 'critical'
const canClose = (c: ComplaintRow, role: string) => role === 'admin' || role === 'compliance' || !closeNeedsCompliance(c)

const STATUS_LABEL: Record<Status, string> = {
  submitted: 'Submitted', under_review: 'Under review', assigned: 'Assigned', investigation: 'Investigation',
  action_required: 'Action required', resolved: 'Resolved', closed: 'Closed', reopened: 'Reopened',
}

async function getComplaint(env: Env, id: string): Promise<ComplaintRow> {
  const row = await env.DB.prepare('SELECT * FROM complaints WHERE id = ?').bind(id).first<ComplaintRow>()
  if (!row) throw new HttpError(404, 'Complaint not found')
  return row
}

/** Active leaders with this job title */
async function leadersTitled(env: Env, title: 'CEO' | 'CHRO'): Promise<number[]> {
  const { results } = await env.DB.prepare("SELECT id FROM users WHERE role = 'executive' AND active = 1 AND UPPER(TRIM(title)) = ?").bind(title).all<{ id: number }>()
  return results.map((r) => r.id)
}
/** Only the CHRO gives the final close */
const isChro = async (env: Env, user: User) => user.role === 'executive' && (await leadersTitled(env, 'CHRO')).includes(user.id)

async function touch(env: Env, id: string) {
  await env.DB.prepare("UPDATE complaints SET updated_at = datetime('now') WHERE id = ?").bind(id).run()
}

async function validCategory(env: Env, slug: unknown): Promise<string> {
  const s = str(slug, 'Category', 1, 60)
  const row = await env.DB.prepare('SELECT slug FROM labor_topics WHERE slug = ?').bind(s).first()
  if (!row) throw new HttpError(400, 'Choose a category')
  return s
}

async function validDepartment(env: Env, id: unknown): Promise<number | null> {
  if (id === null || id === undefined || id === '') return null
  const row = await env.DB.prepare('SELECT id FROM departments WHERE id = ?').bind(Number(id)).first<{ id: number }>()
  if (!row) throw new HttpError(400, 'Choose a department')
  return row.id
}

async function validStore(env: Env, id: unknown): Promise<number> {
  const row = await env.DB.prepare('SELECT id FROM stores WHERE id = ? AND active = 1').bind(Number(id)).first<{ id: number }>()
  if (!row) throw new HttpError(400, 'Choose your store')
  return row.id
}

/** Runs after the response is sent: classify, score, record, escalate critical cases. */
export async function runAnalysis(env: Env, id: string): Promise<void> {
  const c = await getComplaint(env, id)
  const firstRun = !(await env.DB.prepare('SELECT 1 FROM compliance_analysis WHERE complaint_id = ?').bind(id).first())
  const a = await analyze(env, `${c.title}\n\n${c.description}`, c.category, c.reporter_name)
  await env.DB.batch([
    env.DB.prepare(
      `INSERT OR REPLACE INTO compliance_analysis
       (complaint_id, source, category, topic_slugs, suggested_department, required_documents, investigation_steps, concerns, escalation, summary, legal_basis)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, a.source, a.category, JSON.stringify(a.topic_slugs), a.suggested_department, JSON.stringify(a.required_documents),
      JSON.stringify(a.investigation_steps), JSON.stringify(a.concerns), a.escalation, a.summary, JSON.stringify(a.legal_basis)),
    env.DB.prepare('INSERT INTO risk_assessments (complaint_id, score, level, rationale, assessed_by) VALUES (?, ?, ?, ?, NULL)')
      .bind(id, a.risk_score, a.risk_level, a.rationale),
    env.DB.prepare('UPDATE complaints SET risk_score = ?, risk_level = ? WHERE id = ?').bind(a.risk_score, a.risk_level, id),
  ])
  await audit(env, { id: null, role: 'system' }, 'analysis_completed', 'complaint', id, { source: a.source, risk: a.risk_score })
  // A complaint sent straight to a leader goes to that leader only. HR, Compliance and admins are not told.
  if (c.leader_only) {
    if (firstRun) await notify(env, await leaderIds(env, id), `${a.risk_level === 'critical' ? 'Critical complaint' : 'New complaint'} ${id}`, `${a.risk_level} risk: ${c.title}`, `/cases/${id}`)
    return
  }
  if (firstRun) await notify(env, await usersWithRole(env, ['hr']), `New complaint ${id}`, `${a.risk_level} risk: ${c.title}`, `/cases/${id}`)

  if (a.risk_level === 'critical' && !c.escalated_to) {
    await env.DB.prepare("UPDATE complaints SET escalated_to = 'compliance_head', escalated_at = datetime('now') WHERE id = ?").bind(id).run()
    await addEvent(env, id, 'escalated', { note: 'Critical risk: escalated to the Compliance Head', visible: false })
    await notify(env, await usersWithRole(env, ['compliance', 'admin']), `Critical complaint ${id}`, `${c.title}. Needs action now`, `/cases/${id}`)
    await audit(env, { id: null, role: 'system' }, 'escalated', 'complaint', id, { to: 'compliance_head', reason: 'critical' })
  }
}

/**
 * Hourly: when the AI was busy or rate limited, a complaint is classified by keyword rules.
 * Try the AI again for recent open ones, unless someone has already set the risk by hand.
 */
export async function retryAiAnalysis(env: Env): Promise<number> {
  if (!env.GEMINI_API_KEY && !env.ANTHROPIC_API_KEY) return 0
  const { results } = await env.DB.prepare(
    `SELECT c.id FROM complaints c JOIN compliance_analysis a ON a.complaint_id = c.id
     WHERE a.source = 'rules' AND julianday('now') - julianday(c.created_at) < 3
       AND c.status IN (${OPEN_STATUSES.map(() => '?').join(',')})
       AND NOT EXISTS (SELECT 1 FROM risk_assessments r WHERE r.complaint_id = c.id AND r.assessed_by IS NOT NULL)
     ORDER BY c.created_at DESC LIMIT 5`,
  ).bind(...OPEN_STATUSES).all<{ id: string }>()
  for (const { id } of results) await runAnalysis(env, id)
  return results.length
}

async function createComplaint(
  c: Ctx,
  body: Record<string, unknown>,
  reporter: User | null,
): Promise<{ id: string }> {
  // Filed from the public page: no account. Followed with the reference and the reporter's employee ID
  const anonymous = !reporter
  const env = c.env
  const title = str(body.title, 'Title', 4, 160)
  const description = str(body.description, 'Description', 20, 8000)
  const category = await validCategory(env, body.category)
  const departmentId = await validDepartment(env, body.department_id)
  // Every complaint carries who filed it and their store. The case team sees them; the store and its managers do not.
  const storeId = await validStore(env, body.store_id)
  const leaders = await validLeaders(env, body.leaders ?? body.direct_to)
  const toLeaders = leaders.length > 0
  if (!toLeaders && DIRECT_TOPICS.includes(category) && (await activeLeaders(env)).length) throw new HttpError(400, 'Choose at least one leader')
  // The branch and employee ID are always required. A message to leadership needs the name and mobile number too.
  const reporterName = toLeaders || optional(body.reporter_name) ? str(body.reporter_name, 'Full name', 2, 120) : null
  const employeeNo = str(body.employee_no, 'Employee ID', 1, 40)
  if (!/^[A-Za-z0-9-]+$/.test(employeeNo) || !employeeKey(employeeNo)) throw new HttpError(400, 'Employee ID can use letters, numbers and dashes')
  const phoneRaw = typeof body.phone === 'string' ? body.phone.trim() : ''
  if (phoneRaw && !/^\+?[0-9 ()-]{7,20}$/.test(phoneRaw)) throw new HttpError(400, 'Enter a valid mobile number')
  if (toLeaders && !phoneRaw) throw new HttpError(400, 'Mobile number is required')
  const phone = phoneRaw || null
  const people = parsePeople(body.people, reporterName ?? '')
  await checkCeoLimit(env, leaders, employeeNo, reporterName)

  const id = newComplaintId()
  await env.DB.prepare(
    `INSERT INTO complaints (id, title, description, category, department_id, anonymous, reporter_id, pin_hash, store_id, reporter_name, reporter_employee_no, reporter_phone,
       direct_to, leader_only, holder)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, title, description, category, departmentId, anonymous ? 1 : 0, reporter?.id ?? null,
    null, storeId, reporterName, employeeNo, phone, leaders[0] ?? null, toLeaders ? 1 : 0, toLeaders ? null : 'hr').run()
  if (toLeaders) {
    await env.DB.batch(leaders.map((u) => env.DB.prepare('INSERT INTO complaint_leaders (complaint_id, user_id) VALUES (?, ?)').bind(id, u)))
  }
  if (people.length) {
    await env.DB.batch(people.map((p) => env.DB.prepare('INSERT INTO complaint_people (complaint_id, name, name_key, role, relation) VALUES (?, ?, ?, ?, ?)')
      .bind(id, p.name, p.key, p.role, p.relation)))
  }
  await addEvent(env, id, 'created', { status: 'submitted', note: toLeaders ? 'Complaint received by senior leadership' : 'Complaint received' })
  await audit(env, actorOf(reporter), 'complaint_created', 'complaint', id, { without_account: anonymous, leaders })
  if (!toLeaders) await flagRepeatedPeople(env, id, title, people)
  c.executionCtx.waitUntil(runAnalysis(env, id).catch((e) => console.error('analysis failed', id, e)))
  return { id }
}

/** One complaint to the CEO in 12 months, for the same employee ID or the same name */
async function checkCeoLimit(env: Env, chosen: number[], employeeNo: string, name: string | null) {
  const ceos = (await leadersTitled(env, 'CEO')).filter((id) => chosen.includes(id))
  if (!ceos.length) return
  const { results } = await env.DB.prepare(`SELECT c.reporter_employee_no AS no, c.reporter_name AS name FROM complaints c
    WHERE c.created_at > datetime('now', '-1 year') AND EXISTS (SELECT 1 FROM complaint_leaders cl JOIN users u ON u.id = cl.user_id
      WHERE cl.complaint_id = c.id AND UPPER(TRIM(u.title)) = 'CEO')`).all<{ no: string | null; name: string | null }>()
  const no = employeeKey(employeeNo), key = nameKey(name ?? '')
  if (results.some((r) => (r.no && employeeKey(r.no) === no) || (key && r.name && nameKey(r.name) === key))) {
    throw new HttpError(409, 'You can send one complaint a year to the CEO, and you have already sent it. Choose another leader')
  }
}

/** True when an optional text field was filled in */
const optional = (v: unknown) => typeof v === 'string' && v.trim() !== ''

/** The leaders a complaint goes straight to: none (the usual HR route), one, several or all */
async function validLeaders(env: Env, raw: unknown): Promise<number[]> {
  const list = raw === undefined || raw === null || raw === '' ? [] : Array.isArray(raw) ? raw : [raw]
  const ids = [...new Set(list.map(Number))]
  if (!ids.length) return []
  if (ids.length > 10 || ids.some((n) => !Number.isInteger(n) || n <= 0)) throw new HttpError(400, 'Choose who to send it to')
  const { results } = await env.DB.prepare(`SELECT id FROM users WHERE role = 'executive' AND active = 1 AND id IN (${ids.map(() => '?').join(',')})`)
    .bind(...ids).all<{ id: number }>()
  if (results.length !== ids.length) throw new HttpError(400, 'Choose who to send it to')
  return ids
}

/** Leaders a complaint was sent to */
async function leaderIds(env: Env, complaintId: string): Promise<number[]> {
  const { results } = await env.DB.prepare('SELECT user_id FROM complaint_leaders WHERE complaint_id = ? ORDER BY user_id').bind(complaintId).all<{ user_id: number }>()
  return results.map((r) => r.user_id)
}

async function leaderNames(env: Env, complaintId: string) {
  const { results } = await env.DB.prepare(`SELECT u.name, u.title FROM complaint_leaders cl JOIN users u ON u.id = cl.user_id
    WHERE cl.complaint_id = ? ORDER BY u.id`).bind(complaintId).all<{ name: string; title: string | null }>()
  return results
}

/** Active leaders, shown on the complaint form */
async function activeLeaders(env: Env) {
  const { results } = await env.DB.prepare("SELECT id, name, title FROM users WHERE role = 'executive' AND active = 1 ORDER BY id").all()
  return results
}

// ---------- people involved ----------

type Person = { name: string; key: string; role: string | null; relation: 'involved' | 'witness' }

/** The people the employee names. Up to 10; the employee themselves is left out. */
function parsePeople(raw: unknown, reporterName: string): Person[] {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) throw new HttpError(400, 'People involved must be a list')
  if (raw.length > 10) throw new HttpError(400, 'Add at most 10 people')
  const self = nameKey(reporterName), seen = new Set<string>(), out: Person[] = []
  for (const r of raw as Record<string, unknown>[]) {
    if (!r || typeof r.name !== 'string' || !r.name.trim()) continue
    const name = str(r.name, "Person's name", 2, 120)
    const role = typeof r.role === 'string' && r.role.trim() ? str(r.role, 'Their job or role', 1, 80) : null
    const relation = r.relation === 'witness' ? 'witness' : 'involved'
    const key = nameKey(name)
    if (!key || key === self || seen.has(key + relation)) continue
    seen.add(key + relation)
    out.push({ name, key, role, relation })
  }
  return out
}

/** Tell admins when someone this complaint is about has been named in other complaints too. */
async function flagRepeatedPeople(env: Env, id: string, title: string, people: Person[]) {
  for (const p of people.filter((x) => x.relation === 'involved')) {
    const row = await env.DB.prepare("SELECT COUNT(DISTINCT p.complaint_id) AS n FROM complaint_people p JOIN team_complaints c ON c.id = p.complaint_id WHERE p.name_key = ? AND p.relation = 'involved'")
      .bind(p.key).first<{ n: number }>()
    if ((row?.n ?? 0) >= 2) await notify(env, await usersWithRole(env, ['admin']), `${p.name} is named in ${row!.n} complaints`, `${id}: ${title}`, `/cases/${id}`, `Complaint ${id} names someone already named before`)
  }
}

// ---------- evidence files ----------

const MAX_FILE = 25 * 1024 * 1024
const FILE_TYPES: { mime: string; ext: string; test: (b: Uint8Array) => boolean }[] = [
  { mime: 'application/pdf', ext: 'pdf', test: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
  { mime: 'image/png', ext: 'png', test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: 'image/jpeg', ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/webp', ext: 'webp', test: (b) => String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP' },
  { mime: 'video/mp4', ext: 'mp4', test: (b) => String.fromCharCode(...b.slice(4, 8)) === 'ftyp' },
]

async function uploadFile(c: Ctx, complaintId: string, uploaderRole: string, internal: boolean, actor: { id: number | null; role: string }) {
  const length = Number(c.req.header('content-length') ?? 0)
  if (length > MAX_FILE + 64 * 1024) throw new HttpError(413, 'Files can be up to 25 MB')
  const form = await c.req.formData()
  const file = form.get('file')
  if (!file || typeof file === 'string') throw new HttpError(400, 'Choose a file')
  if (file.size > MAX_FILE) throw new HttpError(413, 'Files can be up to 25 MB')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = FILE_TYPES.find((t) => t.test(bytes))
  if (!type) throw new HttpError(415, 'Upload a PDF, PNG, JPG, WEBP or MP4 file')

  const key = `complaints/${complaintId}/${crypto.randomUUID()}.${type.ext}`
  const filename = file.name.replace(/[^\w.\- ()]/g, '_').slice(0, 120) || `evidence.${type.ext}`
  await c.env.FILES.put(key, bytes, { httpMetadata: { contentType: type.mime } })
  await c.env.DB.prepare(
    'INSERT INTO complaint_attachments (complaint_id, r2_key, filename, mime, size, uploaded_by_role, internal) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).bind(complaintId, key, filename, type.mime, bytes.length, uploaderRole, internal ? 1 : 0).run()
  await addEvent(c.env, complaintId, 'evidence', { note: internal ? 'Investigation file added' : 'Evidence uploaded', visible: !internal })
  await audit(c.env, actor, 'evidence_uploaded', 'complaint', complaintId, { filename, internal })
  await touch(c.env, complaintId)
  return { ok: true }
}

async function downloadFile(c: Ctx, complaintId: string, attachmentId: number, allowInternal: boolean, actor: { id: number | null; role: string }) {
  const row = await c.env.DB.prepare('SELECT * FROM complaint_attachments WHERE id = ? AND complaint_id = ?')
    .bind(attachmentId, complaintId)
    .first<{ r2_key: string; filename: string; mime: string; internal: number }>()
  if (!row || (row.internal && !allowInternal)) throw new HttpError(404, 'File not found')
  const obj = await c.env.FILES.get(row.r2_key)
  if (!obj) throw new HttpError(404, 'File not found')
  await audit(c.env, actor, 'evidence_downloaded', 'complaint', complaintId, { attachment: attachmentId })
  return new Response(obj.body, {
    headers: {
      'Content-Type': row.mime,
      'Content-Disposition': `attachment; filename="${row.filename.replace(/"/g, '')}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  })
}

function addDays(utc: string, days: number): string {
  const d = new Date(utc.replace(' ', 'T') + 'Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 19).replace('T', ' ')
}

// ---------- reporter view (anonymous tracker and signed-in employee share it) ----------

async function reporterView(env: Env, id: string) {
  const c = await getComplaint(env, id)
  const [events, messages, files, meta, sentTo] = await Promise.all([
    env.DB.prepare('SELECT type, status, note, created_at FROM complaint_events WHERE complaint_id = ? AND visible = 1 ORDER BY id').bind(id).all(),
    env.DB.prepare("SELECT id, sender_role, body, created_at FROM complaint_messages WHERE complaint_id = ? AND internal = 0 ORDER BY id").bind(id).all(),
    env.DB.prepare('SELECT id, filename, mime, size, uploaded_by_role, created_at FROM complaint_attachments WHERE complaint_id = ? AND internal = 0 ORDER BY id').bind(id).all(),
    env.DB.prepare(`SELECT t.topic_name AS category_name, t.topic_name_ar AS category_name_ar, d.name AS department_name, d.name_ar AS department_name_ar,
        s.code AS store_code, s.name AS store_name, s.name_ar AS store_name_ar, s.city AS store_city
      FROM complaints c JOIN labor_topics t ON t.slug = c.category LEFT JOIN departments d ON d.id = c.department_id LEFT JOIN stores s ON s.id = c.store_id
      WHERE c.id = ?`).bind(id).first(),
    leaderNames(env, id),
  ])
  // Deliberately leaves out risk, analysis, labor law mapping, assignee and internal notes.
  return {
    id: c.id, title: c.title, description: c.description, status: c.status, anonymous: Boolean(c.anonymous),
    ...meta,
    sent_to: sentTo,
    created_at: c.created_at, updated_at: c.updated_at,
    dispute_until: c.status === 'resolved' && c.resolved_at ? addDays(c.resolved_at, DISPUTE_DAYS) : null,
    events: events.results, messages: messages.results, attachments: files.results,
  }
}

function reporterRoutes(resolve: (c: Ctx) => Promise<{ id: string; actor: { id: number | null; role: string } }>) {
  const r = new Hono<AppEnv>()
  r.get('/', async (c) => {
    const { id } = await resolve(c)
    return c.json(await reporterView(c.env, id))
  })
  r.post('/messages', async (c) => {
    const { id, actor } = await resolve(c)
    const body = str((await c.req.json<{ body?: string }>()).body, 'Message', 1, 4000)
    await c.env.DB.prepare("INSERT INTO complaint_messages (complaint_id, sender_id, sender_role, internal, body) VALUES (?, ?, 'reporter', 0, ?)")
      .bind(id, actor.id, body).run()
    await audit(c.env, actor, 'message_sent', 'complaint', id)
    await touch(c.env, id)
    const row = await getComplaint(c.env, id)
    const recipients = row.closing_from ? await leadersTitled(c.env, 'CHRO') : row.leader_only ? await leaderIds(c.env, id) : await usersWithRole(c.env, [row.holder ?? 'hr'])
    await notify(c.env, recipients, `New message on ${id}`, 'The reporter replied', `/cases/${id}`)
    return c.json({ ok: true })
  })
  r.post('/attachments', async (c) => {
    const { id, actor } = await resolve(c)
    return c.json(await uploadFile(c, id, 'reporter', false, actor))
  })
  r.get('/attachments/:aid', async (c) => {
    const { id, actor } = await resolve(c)
    return downloadFile(c, id, Number(c.req.param('aid')), false, actor)
  })
  // The employee agrees the outcome solved it: close now instead of waiting out the dispute window
  r.post('/confirm', async (c) => {
    const { id, actor } = await resolve(c)
    const row = await getComplaint(c.env, id)
    if (row.status !== 'resolved') throw new HttpError(409, 'Only resolved complaints can be confirmed')
    await setStatus(c.env, row, 'closed', 'The employee confirmed the problem is solved', actor)
    return c.json({ ok: true })
  })
  r.post('/reopen', async (c) => {
    const { id, actor } = await resolve(c)
    const row = await getComplaint(c.env, id)
    if (row.status !== 'resolved') throw new HttpError(409, 'This complaint is closed and can no longer be reopened. File a new complaint if the problem continues')
    const reason = str((await c.req.json<{ reason?: string }>()).reason, 'Reason', 5, 2000)
    // A leader-only complaint goes back to that leader, not to HR
    await c.env.DB.prepare(`UPDATE complaints SET status = 'reopened', reopen_count = reopen_count + 1, resolved_at = NULL,
        holder = CASE WHEN leader_only = 1 THEN NULL ELSE 'hr' END, updated_at = datetime('now') WHERE id = ?`).bind(id).run()
    await addEvent(c.env, id, 'status', { status: 'reopened', note: reason })
    await audit(c.env, actor, 'complaint_reopened', 'complaint', id)
    await notify(c.env, row.leader_only ? await leaderIds(c.env, id) : await usersWithRole(c.env, ['hr']), `Complaint ${id} reopened`, reason, `/cases/${id}`)
    return c.json({ ok: true })
  })
  return r
}

// ---------- public routes: meta, anonymous filing, tracking ----------

export const publicRoutes = new Hono<AppEnv>()

publicRoutes.get('/meta', async (c) => {
  const [categories, departments, stores] = await Promise.all([
    c.env.DB.prepare('SELECT slug, topic_name AS name, topic_name_ar AS name_ar FROM labor_topics ORDER BY topic_name').all(),
    c.env.DB.prepare('SELECT id, name, name_ar FROM departments ORDER BY name').all(),
    c.env.DB.prepare('SELECT id, code, name, name_ar, city FROM stores WHERE active = 1 ORDER BY city, name').all(),
  ])
  return c.json({ categories: categories.results, departments: departments.results, stores: stores.results, leaders: await activeLeaders(c.env) })
})

publicRoutes.post('/complaints/anonymous', async (c) => {
  await rateLimit(c.env, `anon:${await clientKey(c)}`, 30, 3600)
  return c.json(await createComplaint(c, await c.req.json(), null), 201)
})

const TRACK_COOKIE = 'wc_track'

publicRoutes.post('/track/login', async (c) => {
  // Followed with the complaint number, the employee ID and the branch it was filed from
  const body = await c.req.json<{ id?: string; employee_no?: string; store_id?: number | string }>()
  const id = str(body.id, 'Complaint number', 4, 20).toUpperCase()
  const employeeNo = str(body.employee_no, 'Employee ID', 1, 40)
  const storeId = Number(body.store_id)
  if (!Number.isInteger(storeId) || storeId <= 0) throw new HttpError(400, 'Choose your branch')
  await rateLimit(c.env, `track-ip:${await clientKey(c)}`, 20, 900)
  const failKey = `track-fail:${id}`
  if (Number((await c.env.KV.get(failKey)) ?? 0) >= 5) throw new HttpError(429, 'Too many attempts for this complaint. Try again in 15 minutes')

  // Only complaints filed without an account open this way; signed-in employees use My complaints
  const row = await c.env.DB.prepare('SELECT store_id, reporter_employee_no AS no FROM complaints WHERE id = ? AND anonymous = 1')
    .bind(id).first<{ store_id: number | null; no: string | null }>()
  // Complaints from before the employee ID was required may have none: those open with the number and branch
  if (!row || row.store_id !== storeId || (row.no && employeeKey(row.no) !== employeeKey(employeeNo))) {
    await c.env.KV.put(failKey, String(Number((await c.env.KV.get(failKey)) ?? 0) + 1), { expirationTtl: 900 })
    throw new HttpError(401, 'Complaint number, employee ID or branch is incorrect')
  }
  const token = newToken()
  await c.env.KV.put(`track:${token}`, id, { expirationTtl: 7200 })
  setCookie(c, TRACK_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'Strict', path: '/api/track', maxAge: 7200 })
  await audit(c.env, { id: null, role: 'anonymous' }, 'complaint_tracked', 'complaint', id)
  return c.json({ ok: true })
})

publicRoutes.post('/track/logout', async (c) => {
  const token = getCookie(c, TRACK_COOKIE)
  if (token) await c.env.KV.delete(`track:${token}`)
  deleteCookie(c, TRACK_COOKIE, { path: '/api/track', secure: true })
  return c.json({ ok: true })
})

publicRoutes.route('/track', reporterRoutes(async (c) => {
  const token = getCookie(c, TRACK_COOKIE)
  const id = token ? await c.env.KV.get(`track:${token}`) : null
  if (!id) throw new HttpError(401, 'Enter your complaint number, employee ID and branch')
  return { id, actor: { id: null, role: 'anonymous' } }
}))

// ---------- signed-in employee ----------

export const employeeRoutes = new Hono<AppEnv>()

employeeRoutes.post('/', async (c) => {
  const user = requireUser(c)
  await rateLimit(c.env, `file:${user.id}`, 10, 3600)
  return c.json(await createComplaint(c, await c.req.json<Record<string, unknown>>(), user), 201)
})

employeeRoutes.get('/', async (c) => {
  const user = requireUser(c)
  const { results } = await c.env.DB.prepare(
    `SELECT c.id, c.title, c.status, c.created_at, c.updated_at, t.topic_name AS category_name, t.topic_name_ar AS category_name_ar
     FROM complaints c JOIN labor_topics t ON t.slug = c.category WHERE c.reporter_id = ? ORDER BY c.created_at DESC`,
  ).bind(user.id).all()
  return c.json({ complaints: results })
})

employeeRoutes.route('/:id', reporterRoutes(async (c) => {
  const user = requireUser(c)
  const id = c.req.param('id') ?? ''
  const row = await c.env.DB.prepare('SELECT id FROM complaints WHERE id = ? AND reporter_id = ?').bind(id, user.id).first()
  if (!row) throw new HttpError(404, 'Complaint not found')
  return { id, actor: actorOf(user) }
}))

// ---------- staff: HR, investigators, compliance, admin ----------

export const caseRoutes = new Hono<AppEnv>()

const SENT_TO_CHRO = "EXISTS (SELECT 1 FROM case_actions ca WHERE ca.complaint_id = c.id AND ca.to_team = 'chro')"
const sentToChro = async (env: Env, id: string) => Boolean(await env.DB.prepare(`SELECT 1 FROM complaints c WHERE c.id = ? AND ${SENT_TO_CHRO}`).bind(id).first())
const SENT_TO_LEADER = 'EXISTS (SELECT 1 FROM complaint_leaders cl WHERE cl.complaint_id = c.id AND cl.user_id = ?)'
/** What waits for this leader: messages sent to them, and for the CHRO also the cases to close */
const leaderInbox = (chro: boolean) => `c.status IN (${OPEN_STATUSES.map((s) => `'${s}'`).join(',')})
  AND ((c.leader_only = 1 AND c.closing_from IS NULL AND ${SENT_TO_LEADER})${chro ? ' OR c.closing_from IS NOT NULL' : ''})`

async function staffCase(c: Ctx): Promise<{ user: User; row: ComplaintRow }> {
  const user = requireRole(c, STAFF_ROLES)
  const row = await getComplaint(c.env, c.req.param('id') ?? '')
  if (user.role === 'investigator' && row.holder !== 'investigator' && row.assigned_to !== user.id) throw new HttpError(404, 'Complaint not found')
  // Leaders see only what was sent to them. While a complaint is leader-only, nobody else sees it, admins included.
  // The CHRO also sees every case sent to them for closing.
  if (user.role === 'executive' ? !(await leaderIds(c.env, row.id)).includes(user.id) && !((await sentToChro(c.env, row.id)) && (await isChro(c.env, user))) : row.leader_only === 1) throw new HttpError(404, 'Complaint not found')
  return { user, row }
}

caseRoutes.get('/', async (c) => {
  const user = requireRole(c, STAFF_ROLES)
  const { status, risk, q, view, rom, am, store } = c.req.query()
  const where: string[] = []
  const args: unknown[] = []
  // Investigators see what is with their team, plus cases they worked on
  if (user.role === 'investigator') { where.push("(c.holder = 'investigator' OR c.assigned_to = ?)"); args.push(user.id) }
  const chro = await isChro(c.env, user)
  if (user.role === 'executive') { where.push(chro ? `(${SENT_TO_LEADER} OR ${SENT_TO_CHRO})` : SENT_TO_LEADER); args.push(user.id) } else where.push('c.leader_only = 0')
  if (status && (STATUSES as readonly string[]).includes(status)) { where.push('c.status = ?'); args.push(status) }
  if (view === 'inbox') {
    if (user.role === 'executive') { where.push(leaderInbox(chro)); args.push(user.id) }
    else if (user.role === 'admin') where.push('c.holder IS NOT NULL')
    else { where.push('c.holder = ?'); args.push(user.role) }
  }
  if (view === 'closed') where.push("c.status IN ('resolved','closed')")
  if (view === 'open') where.push(`c.status IN (${OPEN_STATUSES.map((s) => `'${s}'`).join(',')})`)
  if (risk && ['low', 'medium', 'high', 'critical'].includes(risk)) { where.push('c.risk_level = ?'); args.push(risk) }
  if (q) { where.push('(c.id LIKE ? OR c.title LIKE ? OR s.code LIKE ? OR s.name LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`) }
  if (rom) { where.push('s.regional_manager = ?'); args.push(rom) }
  if (am) { where.push('s.area_manager = ?'); args.push(am) }
  if (store) { where.push('s.id = ?'); args.push(Number(store)) }
  const { results } = await c.env.DB.prepare(
    `SELECT c.id, c.title, c.status, c.risk_level, c.risk_score, c.anonymous, c.created_at, c.updated_at, c.escalated_to, CASE WHEN c.closing_from IS NOT NULL THEN 'chro' ELSE c.holder END AS holder, c.leader_only,
            COALESCE((SELECT MAX(a.created_at) FROM case_actions a WHERE a.complaint_id = c.id), c.created_at) AS holder_since,
            t.topic_name AS category_name, t.topic_name_ar AS category_name_ar, d.name AS department_name, d.name_ar AS department_name_ar, u.name AS assignee_name,
            s.code AS store_code, s.name AS store_name, s.name_ar AS store_name_ar, s.city AS store_city, s.area_manager, s.regional_manager
     FROM complaints c JOIN labor_topics t ON t.slug = c.category
     LEFT JOIN departments d ON d.id = c.department_id LEFT JOIN users u ON u.id = c.assigned_to LEFT JOIN stores s ON s.id = c.store_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY CASE c.risk_level WHEN 'critical' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, c.created_at DESC
     LIMIT 200`,
  ).bind(...args).all()
  return c.json({ complaints: results })
})

// Number of cases waiting for the signed-in team, for the menu badge
caseRoutes.get('/inbox-count', async (c) => {
  const user = requireRole(c, STAFF_ROLES)
  const row = user.role === 'executive'
    ? await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM complaints c WHERE ${leaderInbox(await isChro(c.env, user))}`).bind(user.id).first<{ n: number }>()
    : user.role === 'admin'
      ? await c.env.DB.prepare('SELECT COUNT(*) AS n FROM team_complaints WHERE holder IS NOT NULL').first<{ n: number }>()
      : await c.env.DB.prepare('SELECT COUNT(*) AS n FROM team_complaints WHERE holder = ?').bind(user.role).first<{ n: number }>()
  return c.json({ count: row?.n ?? 0 })
})

caseRoutes.get('/:id', async (c) => {
  const { user, row } = await staffCase(c)
  const id = row.id
  const env = c.env
  const [events, messages, files, findings, analysis, risks, meta, actions, people] = await Promise.all([
    env.DB.prepare('SELECT type, status, note, visible, created_at FROM complaint_events WHERE complaint_id = ? ORDER BY id').bind(id).all(),
    env.DB.prepare('SELECT m.id, m.sender_role, m.internal, m.body, m.created_at, COALESCE(u.name, c.reporter_name) AS sender_name FROM complaint_messages m JOIN complaints c ON c.id = m.complaint_id LEFT JOIN users u ON u.id = m.sender_id WHERE m.complaint_id = ? ORDER BY m.id').bind(id).all(),
    env.DB.prepare('SELECT id, filename, mime, size, uploaded_by_role, internal, created_at FROM complaint_attachments WHERE complaint_id = ? ORDER BY id').bind(id).all(),
    env.DB.prepare('SELECT i.id, i.kind, i.body, i.created_at, u.name AS author_name FROM investigations i JOIN users u ON u.id = i.author_id WHERE i.complaint_id = ? ORDER BY i.id').bind(id).all(),
    env.DB.prepare('SELECT * FROM compliance_analysis WHERE complaint_id = ?').bind(id).first<Record<string, string>>(),
    env.DB.prepare('SELECT r.score, r.level, r.rationale, r.created_at, u.name AS assessed_by_name FROM risk_assessments r LEFT JOIN users u ON u.id = r.assessed_by WHERE r.complaint_id = ? ORDER BY r.id DESC').bind(id).all(),
    env.DB.prepare(`SELECT t.topic_name AS category_name, t.topic_name_ar AS category_name_ar, d.name AS department_name, d.name_ar AS department_name_ar, a.name AS assignee_name, r.email AS reporter_email,
        s.code AS store_code, s.name AS store_name, s.name_ar AS store_name_ar, s.city AS store_city, s.region AS store_region, s.area_manager, s.regional_manager
      FROM complaints c JOIN labor_topics t ON t.slug = c.category LEFT JOIN departments d ON d.id = c.department_id
      LEFT JOIN users a ON a.id = c.assigned_to LEFT JOIN users r ON r.id = c.reporter_id LEFT JOIN stores s ON s.id = c.store_id WHERE c.id = ?`).bind(id).first<Record<string, string | null>>(),
    env.DB.prepare('SELECT a.id, a.from_team, a.to_team, a.note, a.created_at, u.name AS author_name FROM case_actions a LEFT JOIN users u ON u.id = a.author_id WHERE a.complaint_id = ? ORDER BY a.id DESC').bind(id).all(),
    // For the admin: the other complaints each person is named in
    env.DB.prepare(`SELECT p.id, p.name, p.role, p.relation, p.name_key,
        (SELECT GROUP_CONCAT(DISTINCT o.complaint_id) FROM complaint_people o JOIN team_complaints oc ON oc.id = o.complaint_id
          WHERE o.name_key = p.name_key AND o.relation = 'involved' AND o.complaint_id <> p.complaint_id) AS others
      FROM complaint_people p WHERE p.complaint_id = ? ORDER BY p.relation, p.id`).bind(id).all<{ id: number; name: string; role: string | null; relation: string; name_key: string; others: string | null }>(),
  ])

  let topics: unknown[] = []
  const seeLaw = user.role === 'compliance' || user.role === 'admin'
  if (analysis) {
    const slugs = JSON.parse(analysis.topic_slugs) as string[]
    const { results } = await env.DB.prepare(
      `SELECT slug, topic_name, topic_name_ar, heatmap_group, summary, risk_level, legal_reference, employer_obligations, employee_rights
       FROM labor_topics WHERE slug IN (${slugs.map(() => '?').join(',')})`,
    ).bind(...slugs).all<Record<string, string>>()
    topics = results.map((t) => (seeLaw ? t : { slug: t.slug, topic_name: t.topic_name, topic_name_ar: t.topic_name_ar, heatmap_group: t.heatmap_group, summary: t.summary, risk_level: t.risk_level }))
  }

  if (c.req.query('prefetch') !== '1') await audit(env, user, 'complaint_viewed', 'complaint', id)
  const sentTo = await leaderNames(env, id)
  const chro = await isChro(env, user)
  const leaderActs = user.role === 'executive' && (OPEN_STATUSES as readonly string[]).includes(row.status)
    && (row.closing_from ? chro : row.leader_only === 1 && (await leaderIds(env, id)).includes(user.id))
  const isInvestigator = user.role === 'investigator'
  return c.json({
    id, title: row.title, description: row.description, status: row.status, category: row.category,
    ...meta, department_id: row.department_id,
    anonymous: Boolean(row.anonymous),
    // The case team needs to reach the employee. The reporter's store and managers never get this.
    reporter: { name: row.reporter_name, employee_no: row.reporter_employee_no, phone: row.reporter_phone, email: meta?.reporter_email ?? null },
    assigned_to: row.assigned_to,
    risk_level: isInvestigator ? null : row.risk_level, risk_score: isInvestigator ? null : row.risk_score,
    escalated_to: row.escalated_to, escalated_at: row.escalated_at, reopen_count: row.reopen_count,
    holder: row.closing_from ? 'chro' : row.leader_only ? 'leadership' : row.holder,
    sent_to: sentTo, leader_only: row.leader_only === 1,
    can_act: leaderActs || (row.holder !== null && (user.role === row.holder || user.role === 'admin')),
    can_close: leaderActs || canClose(row, user.role),
    // Anyone else who closes sends the case to the CHRO, who decides
    final_close: chro, closing: row.closing_from !== null, actions: actions.results,
    people: people.results.map((p) => ({ id: p.id, name: p.name, role: p.role, relation: p.relation,
      other_cases: user.role === 'admin' && p.relation === 'involved' && p.others ? p.others.split(',') : [] })),
    dispute_until: row.status === 'resolved' && row.resolved_at ? addDays(row.resolved_at, DISPUTE_DAYS) : null,
    created_at: row.created_at, updated_at: row.updated_at, resolved_at: row.resolved_at,
    events: events.results, messages: messages.results, attachments: files.results, investigations: findings.results,
    analysis: analysis && {
      source: analysis.source,
      summary: isInvestigator ? null : analysis.summary,
      suggested_department: isInvestigator ? null : analysis.suggested_department,
      escalation: isInvestigator ? null : analysis.escalation,
      concerns: isInvestigator ? [] : JSON.parse(analysis.concerns),
      required_documents: JSON.parse(analysis.required_documents),
      investigation_steps: JSON.parse(analysis.investigation_steps),
      legal_basis: seeLaw ? JSON.parse(analysis.legal_basis ?? '[]') : [],
    },
    topics: isInvestigator ? [] : topics,
    risk_history: isInvestigator ? [] : risks.results,
  })
})

caseRoutes.patch('/:id/status', async (c) => {
  const { row } = await staffCase(c)
  const user = requireRole(c, ['hr', 'compliance', 'admin'])
  const body = await c.req.json<{ status?: string; note?: string }>()
  const status = body.status as Status
  if (row.closing_from) throw new HttpError(409, `This case is with ${TEAM_NAME.chro}`)
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Unknown status')
  if (status === row.status) throw new HttpError(409, 'The complaint already has this status')
  const note = body.note ? str(body.note, 'Note', 1, 2000) : null
  const done = status === 'resolved' || status === 'closed'
  if (done) throw new HttpError(409, 'Only the CHRO can close a case')
  await setStatus(c.env, row, status, note, user)
  return c.json({ ok: true })
})

async function setStatus(env: Env, row: ComplaintRow, status: Status, note: string | null, user: { id: number | null; role: string }) {
  const done = status === 'resolved' || status === 'closed'
  await env.DB.prepare(
    `UPDATE complaints SET status = ?, updated_at = datetime('now'), closing_from = NULL,
       resolved_at = CASE WHEN ? THEN COALESCE(resolved_at, datetime('now')) ELSE NULL END,
       holder = CASE WHEN ? THEN NULL WHEN holder IS NULL AND leader_only = 0 THEN 'hr' ELSE holder END,
       reopen_count = reopen_count + ? WHERE id = ?`,
  ).bind(status, done ? 1 : 0, done ? 1 : 0, status === 'reopened' ? 1 : 0, row.id).run()
  await addEvent(env, row.id, 'status', { status, note: note ?? STATUS_LABEL[status] })
  await audit(env, user, status === 'closed' ? 'complaint_closed' : 'status_changed', 'complaint', row.id, { from: row.status, to: status })
  if (row.reporter_id) await notify(env, [row.reporter_id], `Update on ${row.id}`, `Status: ${STATUS_LABEL[status]}`, `/my/${row.id}`)
}

// The one workflow action: the team holding the case says what it did and sends it on, or closes it.
caseRoutes.post('/:id/handoff', async (c) => {
  const { user, row } = await staffCase(c)
  const body = await c.req.json<{ to?: string; note?: string }>()
  const byLeader = user.role === 'executive'
  const chro = await isChro(c.env, user)
  if (row.closing_from) {
    // Waiting for the final close: nobody but the CHRO acts, admins included
    if (!chro) throw new HttpError(403, `This case is with ${TEAM_NAME.chro}`)
  } else if (byLeader) {
    // A leader decides on a complaint sent to them: ask to close it, or involve a team
    if (!row.leader_only || !(OPEN_STATUSES as readonly string[]).includes(row.status) || !(await leaderIds(c.env, row.id)).includes(user.id)) throw new HttpError(409, 'This case is no longer with you')
  } else {
    if (!row.holder) throw new HttpError(409, 'This case is already closed')
    if (user.role !== row.holder && user.role !== 'admin') throw new HttpError(403, `This case is with ${TEAM_NAME[row.holder]}`)
  }
  const note = str(body.note, 'What you did', 3, 4000)
  const to = body.to
  // The CHRO can give a classified message back to the leaders it was sent to, without any team seeing it
  const backToLeaders = to === 'leadership' && row.closing_from !== null && row.leader_only === 1
  if (to !== 'close' && !backToLeaders && !(TEAMS as readonly string[]).includes(to ?? '')) throw new HttpError(400, 'Choose who gets the case next')
  if (to === 'close' && !byLeader && !canClose(row, user.role)) throw new HttpError(409, 'Send a high or critical case to Compliance before it is closed')
  const from: Holder = row.closing_from ? 'chro' : byLeader ? 'leadership' : row.holder!
  const askChro = to === 'close' && !chro
  const chros = askChro ? await leadersTitled(c.env, 'CHRO') : []
  if (askChro && !chros.length) throw new HttpError(409, 'There is no active CHRO account to close this case. Ask an admin to add one')

  await c.env.DB.prepare('INSERT INTO case_actions (complaint_id, author_id, from_team, to_team, note) VALUES (?, ?, ?, ?, ?)')
    .bind(row.id, user.id, from, askChro ? 'chro' : to, note).run()
  await audit(c.env, user, 'case_handoff', 'complaint', row.id, { from, to: askChro ? 'chro' : to })
  if (byLeader) {
    const others = (await leaderIds(c.env, row.id)).filter((u) => u !== user.id)
    if (others.length) await notify(c.env, others, `${row.id}: ${user.name} ${to === 'close' && chro ? 'closed it' : `sent it to ${TEAM_NAME[askChro ? 'chro' : to as Holder]}`}`, note, `/cases/${row.id}`)
  }
  if (askChro) {
    await c.env.DB.prepare("UPDATE complaints SET closing_from = ?, holder = NULL, status = 'under_review', updated_at = datetime('now') WHERE id = ?").bind(from, row.id).run()
    if (row.status !== 'under_review') await addEvent(c.env, row.id, 'status', { status: 'under_review', note: STATUS_LABEL.under_review })
    await notify(c.env, chros, `${row.id} needs your approval to close`, note, `/cases/${row.id}`)
    return c.json({ ok: true })
  }
  if (backToLeaders) {
    await c.env.DB.prepare("UPDATE complaints SET closing_from = NULL, updated_at = datetime('now') WHERE id = ?").bind(row.id).run()
    return c.json({ ok: true })
  }
  if (to === 'close') {
    // The closing note is the outcome the employee reads
    await setStatus(c.env, row, 'resolved', note, user)
    return c.json({ ok: true })
  }
  const team = to as Team
  const status = TEAM_STATUS[team]
  const keep = user.role === 'investigator' // investigators keep read access to cases they worked on
  // Once a leader involves a team, the case joins the normal flow and that team can see it
  await c.env.DB.prepare(`UPDATE complaints SET holder = ?, status = ?, leader_only = 0, closing_from = NULL, updated_at = datetime('now')
      ${keep ? ', assigned_to = COALESCE(assigned_to, ?)' : ''} WHERE id = ?`)
    .bind(team, status, ...(keep ? [user.id] : []), row.id).run()
  if (status !== row.status) await addEvent(c.env, row.id, 'status', { status, note: STATUS_LABEL[status] })
  await notify(c.env, await usersWithRole(c.env, [team]), `${row.id} sent to you by ${TEAM_NAME[from]}`, note, `/cases/${row.id}`)
  return c.json({ ok: true })
})

// Hourly: resolved complaints nobody disputed within DISPUTE_DAYS close themselves
export async function autoCloseResolved(env: Env): Promise<number> {
  const { results } = await env.DB.prepare(`SELECT * FROM complaints WHERE status = 'resolved' AND resolved_at IS NOT NULL
    AND julianday('now') - julianday(resolved_at) >= ?`).bind(DISPUTE_DAYS).all<ComplaintRow>()
  for (const row of results) {
    await setStatus(env, row, 'closed', `Closed after ${DISPUTE_DAYS} days with no dispute`, { id: null, role: 'system' })
  }
  return results.length
}

caseRoutes.patch('/:id/assign', async (c) => {
  const { row } = await staffCase(c)
  const user = requireRole(c, ['hr', 'admin'])
  if (row.closing_from) throw new HttpError(409, `This case is with ${TEAM_NAME.chro}`)
  const investigatorId = Number((await c.req.json<{ investigator_id?: number }>()).investigator_id)
  const inv = await c.env.DB.prepare("SELECT id, name FROM users WHERE id = ? AND role = 'investigator' AND active = 1")
    .bind(investigatorId).first<{ id: number; name: string }>()
  if (!inv) throw new HttpError(400, 'Choose an active investigator')
  const moveToAssigned = row.status === 'submitted' || row.status === 'under_review'
  await c.env.DB.prepare(
    `UPDATE complaints SET assigned_to = ?, holder = 'investigator', status = CASE WHEN ? THEN 'assigned' ELSE status END, updated_at = datetime('now') WHERE id = ?`,
  ).bind(inv.id, moveToAssigned ? 1 : 0, row.id).run()
  if (moveToAssigned) await addEvent(c.env, row.id, 'status', { status: 'assigned', note: 'An investigator has been assigned' })
  await addEvent(c.env, row.id, 'assigned', { note: `Assigned to ${inv.name}`, visible: false })
  await audit(c.env, user, 'assignment_updated', 'complaint', row.id, { investigator: inv.id, previous: row.assigned_to })
  await notify(c.env, [inv.id], `Case ${row.id} assigned to you`, row.title, `/cases/${row.id}`)
  return c.json({ ok: true })
})

caseRoutes.post('/:id/risk', async (c) => {
  const { row } = await staffCase(c)
  const user = requireRole(c, ['compliance', 'admin'])
  const body = await c.req.json<{ score?: number; rationale?: string }>()
  const score = Math.round(Number(body.score))
  if (!(score >= 1 && score <= 10)) throw new HttpError(400, 'Risk score must be 1 to 10')
  const rationale = str(body.rationale, 'Rationale', 5, 2000)
  const level = riskLevel(score)
  await c.env.DB.batch([
    c.env.DB.prepare('INSERT INTO risk_assessments (complaint_id, score, level, rationale, assessed_by) VALUES (?, ?, ?, ?, ?)').bind(row.id, score, level, rationale, user.id),
    c.env.DB.prepare("UPDATE complaints SET risk_score = ?, risk_level = ?, updated_at = datetime('now') WHERE id = ?").bind(score, level, row.id),
  ])
  await audit(c.env, user, 'risk_updated', 'complaint', row.id, { from: row.risk_score, to: score })
  return c.json({ ok: true })
})

caseRoutes.post('/:id/reanalyze', async (c) => {
  const { row } = await staffCase(c)
  const user = requireRole(c, ['hr', 'compliance', 'admin'])
  await runAnalysis(c.env, row.id)
  await audit(c.env, user, 'analysis_rerun', 'complaint', row.id)
  return c.json({ ok: true })
})

caseRoutes.post('/:id/messages', async (c) => {
  const { user, row } = await staffCase(c)
  const body = await c.req.json<{ body?: string; internal?: boolean }>()
  const text = str(body.body, 'Message', 1, 4000)
  const internal = body.internal === true
  await c.env.DB.prepare('INSERT INTO complaint_messages (complaint_id, sender_id, sender_role, internal, body) VALUES (?, ?, ?, ?, ?)')
    .bind(row.id, user.id, user.role, internal ? 1 : 0, text).run()
  if (!internal) await addEvent(c.env, row.id, 'message', { note: 'You have a new message' })
  await audit(c.env, user, internal ? 'internal_note_added' : 'message_sent', 'complaint', row.id)
  await touch(c.env, row.id)
  if (!internal && row.reporter_id) await notify(c.env, [row.reporter_id], `New message on ${row.id}`, user.role === 'executive' ? 'Leadership sent you a message' : 'HR sent you a message', `/my/${row.id}`)
  return c.json({ ok: true })
})

caseRoutes.post('/:id/investigations', async (c) => {
  const { user, row } = await staffCase(c)
  const body = await c.req.json<{ kind?: string; body?: string }>()
  const kind = body.kind === 'finding' ? 'finding' : 'note'
  const text = str(body.body, kind === 'finding' ? 'Finding' : 'Note', 3, 8000)
  await c.env.DB.prepare('INSERT INTO investigations (complaint_id, author_id, kind, body) VALUES (?, ?, ?, ?)').bind(row.id, user.id, kind, text).run()
  if (row.status === 'assigned') {
    await c.env.DB.prepare("UPDATE complaints SET status = 'investigation' WHERE id = ?").bind(row.id).run()
    await addEvent(c.env, row.id, 'status', { status: 'investigation', note: 'Investigation started' })
  }
  await audit(c.env, user, kind === 'finding' ? 'finding_added' : 'investigation_note_added', 'complaint', row.id)
  await touch(c.env, row.id)
  return c.json({ ok: true })
})

caseRoutes.post('/:id/attachments', async (c) => {
  const { user, row } = await staffCase(c)
  return c.json(await uploadFile(c, row.id, user.role, true, user))
})

caseRoutes.get('/:id/attachments/:aid', async (c) => {
  const { user, row } = await staffCase(c)
  return downloadFile(c, row.id, Number(c.req.param('aid')), true, user)
})

export const staffDirectory = new Hono<AppEnv>()
staffDirectory.get('/', async (c) => {
  requireRole(c, ['hr', 'compliance', 'admin'])
  const role = c.req.query('role') as Role | undefined
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, role FROM users WHERE active = 1 AND role ${role ? '= ?' : "!= 'employee'"} ORDER BY name`,
  ).bind(...(role ? [role] : [])).all()
  return c.json({ users: results })
})
