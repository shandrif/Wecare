import { Hono } from 'hono'
import { requireRole, validatePassword } from './auth'
import { type AppEnv, type Env, type Role, HttpError, audit, emailReady, hashSecret, sendEmail, str } from './lib'

const ROLES: Role[] = ['employee', 'investigator', 'hr', 'compliance', 'admin', 'executive']

/** A leader's job title (CEO, COO, CHRO, Operations Director), shown to employees choosing who to send a complaint to */
const leaderTitle = (v: unknown) => str(v, 'Job title', 2, 60)

export const adminRoutes = new Hono<AppEnv>()

// ---------- users ----------

adminRoutes.get('/users', async (c) => {
  requireRole(c, ['admin'])
  const { results } = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.role, u.title, u.active, u.department_id, d.name AS department_name, d.name_ar AS department_name_ar, u.created_at
     FROM users u LEFT JOIN departments d ON d.id = u.department_id ORDER BY u.name`,
  ).all()
  return c.json({ users: results })
})

adminRoutes.post('/users', async (c) => {
  const admin = requireRole(c, ['admin'])
  const body = await c.req.json<Record<string, unknown>>()
  const email = str(body.email, 'Email', 3, 200).toLowerCase()
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email')
  const name = str(body.name, 'Name', 2, 120)
  const role = body.role as Role
  if (!ROLES.includes(role)) throw new HttpError(400, 'Choose a role')
  const title = role === 'executive' ? leaderTitle(body.title) : null
  const password = validatePassword(body.password)
  const exists = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
  if (exists) throw new HttpError(409, 'A user with this email already exists')
  const res = await c.env.DB.prepare(
    'INSERT INTO users (email, name, role, title, department_id, password_hash, must_change_password) VALUES (?, ?, ?, ?, ?, ?, 1)',
  ).bind(email, name, role, title, body.department_id ? Number(body.department_id) : null, await hashSecret(password)).run()
  await audit(c.env, admin, 'user_created', 'user', res.meta.last_row_id, { email, role })
  return c.json({ id: res.meta.last_row_id }, 201)
})

adminRoutes.patch('/users/:id', async (c) => {
  const admin = requireRole(c, ['admin'])
  const id = Number(c.req.param('id'))
  const body = await c.req.json<Record<string, unknown>>()
  const target = await c.env.DB.prepare('SELECT id, role, active FROM users WHERE id = ?').bind(id).first<{ id: number; role: Role; active: number }>()
  if (!target) throw new HttpError(404, 'User not found')
  if (id === admin.id && (body.active === false || (body.role && body.role !== 'admin'))) {
    throw new HttpError(400, 'You cannot remove your own admin access')
  }
  const sets: string[] = []
  const args: unknown[] = []
  if (body.name !== undefined) { sets.push('name = ?'); args.push(str(body.name, 'Name', 2, 120)) }
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role as Role)) throw new HttpError(400, 'Choose a role')
    sets.push('role = ?'); args.push(body.role)
  }
  if (body.title !== undefined) { sets.push('title = ?'); args.push(body.title ? leaderTitle(body.title) : null) }
  if (body.role === 'executive' && body.title === undefined && !(await c.env.DB.prepare('SELECT title FROM users WHERE id = ?').bind(id).first<{ title: string | null }>())?.title) {
    throw new HttpError(400, 'Add a job title for this leader first')
  }
  if (body.department_id !== undefined) { sets.push('department_id = ?'); args.push(body.department_id ? Number(body.department_id) : null) }
  if (body.active !== undefined) { sets.push('active = ?'); args.push(body.active ? 1 : 0) }
  if (body.password !== undefined) {
    sets.push('password_hash = ?', 'must_change_password = 1'); args.push(await hashSecret(validatePassword(body.password)))
  }
  if (!sets.length) throw new HttpError(400, 'Nothing to update')
  await c.env.DB.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).bind(...args, id).run()
  const changed = Object.keys(body).filter((k) => k !== 'password')
  await audit(c.env, admin, 'user_updated', 'user', id, { changed, password_reset: body.password !== undefined })
  return c.json({ ok: true })
})

// ---------- departments ----------

adminRoutes.post('/departments', async (c) => {
  const admin = requireRole(c, ['admin'])
  const body = await c.req.json<{ name?: string; name_ar?: string }>()
  const name = str(body.name, 'Name', 2, 80)
  const nameAr = body.name_ar?.trim() ? str(body.name_ar, 'Arabic name', 2, 80) : null
  const exists = await c.env.DB.prepare('SELECT id FROM departments WHERE name = ?').bind(name).first()
  if (exists) throw new HttpError(409, 'This department already exists')
  const res = await c.env.DB.prepare('INSERT INTO departments (name, name_ar) VALUES (?, ?)').bind(name, nameAr).run()
  await audit(c.env, admin, 'department_created', 'department', res.meta.last_row_id, { name })
  return c.json({ id: res.meta.last_row_id }, 201)
})

adminRoutes.patch('/departments/:id', async (c) => {
  const admin = requireRole(c, ['admin'])
  const id = Number(c.req.param('id'))
  const body = await c.req.json<{ name?: string; name_ar?: string }>()
  const name = str(body.name, 'Name', 2, 80)
  const nameAr = body.name_ar?.trim() ? str(body.name_ar, 'Arabic name', 2, 80) : null
  await c.env.DB.prepare('UPDATE departments SET name = ?, name_ar = ? WHERE id = ?').bind(name, nameAr, id).run()
  await audit(c.env, admin, 'department_renamed', 'department', id, { name })
  return c.json({ ok: true })
})

// ---------- stores and operations hierarchy ----------

const STORE_FIELDS = [['code', 'Store ID', 1, 20], ['name', 'Store name', 2, 120], ['city', 'City', 2, 60], ['region', 'Region', 2, 60],
  ['area_manager', 'Area manager', 2, 120], ['regional_manager', 'Regional ops manager', 2, 120]] as const

function storeValues(body: Record<string, unknown>) {
  const v = Object.fromEntries(STORE_FIELDS.map(([f, label, min, max]) => [f, str(body[f], label, min, max)])) as Record<(typeof STORE_FIELDS)[number][0], string>
  v.code = v.code.toUpperCase()
  const nameAr = typeof body.name_ar === 'string' && body.name_ar.trim() ? str(body.name_ar, 'Arabic name', 2, 120) : null
  return { ...v, name_ar: nameAr }
}

adminRoutes.get('/stores', async (c) => {
  requireRole(c, ['hr', 'compliance', 'admin'])
  const { results } = await c.env.DB.prepare(
    `SELECT s.*, (SELECT COUNT(*) FROM team_complaints c WHERE c.store_id = s.id) AS complaints
     FROM stores s ORDER BY s.regional_manager, s.area_manager, s.city, s.name`,
  ).all()
  return c.json({ stores: results })
})

adminRoutes.post('/stores', async (c) => {
  const admin = requireRole(c, ['admin'])
  const v = storeValues(await c.req.json())
  if (await c.env.DB.prepare('SELECT id FROM stores WHERE code = ?').bind(v.code).first()) throw new HttpError(409, 'A store with this ID already exists')
  const res = await c.env.DB.prepare(
    'INSERT INTO stores (code, name, name_ar, city, region, area_manager, regional_manager) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).bind(v.code, v.name, v.name_ar, v.city, v.region, v.area_manager, v.regional_manager).run()
  await audit(c.env, admin, 'store_created', 'store', v.code, v)
  return c.json({ id: res.meta.last_row_id }, 201)
})

adminRoutes.patch('/stores/:id', async (c) => {
  const admin = requireRole(c, ['admin'])
  const id = Number(c.req.param('id'))
  const body = await c.req.json<Record<string, unknown>>()
  const current = await c.env.DB.prepare('SELECT code FROM stores WHERE id = ?').bind(id).first<{ code: string }>()
  if (!current) throw new HttpError(404, 'Store not found')
  if (body.active !== undefined && Object.keys(body).length === 1) {
    await c.env.DB.prepare("UPDATE stores SET active = ?, updated_at = datetime('now') WHERE id = ?").bind(body.active ? 1 : 0, id).run()
    await audit(c.env, admin, body.active ? 'store_reopened' : 'store_closed', 'store', current.code)
    return c.json({ ok: true })
  }
  const v = storeValues(body)
  if (await c.env.DB.prepare('SELECT id FROM stores WHERE code = ? AND id != ?').bind(v.code, id).first()) throw new HttpError(409, 'A store with this ID already exists')
  // Complaints keep their store; reassigning an area manager moves the store's history with it
  await c.env.DB.prepare(
    "UPDATE stores SET code = ?, name = ?, name_ar = ?, city = ?, region = ?, area_manager = ?, regional_manager = ?, updated_at = datetime('now') WHERE id = ?",
  ).bind(v.code, v.name, v.name_ar, v.city, v.region, v.area_manager, v.regional_manager, id).run()
  await audit(c.env, admin, 'store_updated', 'store', v.code, v)
  return c.json({ ok: true })
})

// ---------- labor knowledge base ----------

const TOPIC_FIELDS = ['topic_name', 'topic_name_ar', 'heatmap_group', 'summary', 'keywords', 'legal_reference', 'employer_obligations',
  'employee_rights', 'required_documents', 'recommended_actions'] as const

adminRoutes.get('/topics', async (c) => {
  requireRole(c, ['hr', 'compliance', 'admin'])
  const { results } = await c.env.DB.prepare('SELECT * FROM labor_topics ORDER BY risk_score DESC, topic_name').all()
  return c.json({ topics: results })
})

adminRoutes.put('/topics/:id', async (c) => {
  const admin = requireRole(c, ['admin'])
  const id = Number(c.req.param('id'))
  const body = await c.req.json<Record<string, unknown>>()
  const values = TOPIC_FIELDS.map((f) =>
    f === 'legal_reference' || f === 'topic_name_ar' ? (typeof body[f] === 'string' && (body[f] as string).trim() ? str(body[f], f.replace(/_/g, ' '), 1, 500) : null)
      : str(body[f], f.replace(/_/g, ' '), 1, 4000))
  const score = Math.round(Number(body.risk_score))
  if (!(score >= 1 && score <= 10)) throw new HttpError(400, 'Risk score must be 1 to 10')
  const level = score >= 9 ? 'critical' : score >= 7 ? 'high' : score >= 4 ? 'medium' : 'low'
  await c.env.DB.prepare(
    `UPDATE labor_topics SET ${TOPIC_FIELDS.map((f) => `${f} = ?`).join(', ')}, risk_score = ?, risk_level = ?, updated_at = datetime('now') WHERE id = ?`,
  ).bind(...values, score, level, id).run()
  await audit(c.env, admin, 'labor_topic_updated', 'labor_topic', id)
  return c.json({ ok: true })
})

// ---------- audit log ----------

adminRoutes.get('/audit', async (c) => {
  requireRole(c, ['admin'])
  const { entity_id, action, before } = c.req.query()
  const where: string[] = []
  const args: unknown[] = []
  if (entity_id) { where.push('l.entity_id = ?'); args.push(entity_id) }
  if (action) { where.push('l.action = ?'); args.push(action) }
  if (before) { where.push('l.id < ?'); args.push(Number(before)) }
  const { results } = await c.env.DB.prepare(
    `SELECT l.id, l.at, l.actor_role, l.action, l.entity, l.entity_id, l.detail, u.name AS actor_name
     FROM audit_logs l LEFT JOIN users u ON u.id = l.actor_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY l.id DESC LIMIT 100`,
  ).bind(...args).all()
  return c.json({ entries: results })
})

// ---------- settings ----------

adminRoutes.get('/settings', async (c) => {
  requireRole(c, ['admin'])
  const { results } = await c.env.DB.prepare('SELECT key, value FROM system_settings').all<{ key: string; value: string }>()
  const [leaders, alerts, email] = await Promise.all([
    c.env.DB.prepare("SELECT id, name, title FROM users WHERE role = 'executive' AND active = 1 ORDER BY id").all<{ id: number; name: string; title: string | null }>(),
    c.env.DB.prepare('SELECT target, emails FROM alert_emails').all<{ target: string; emails: string }>(),
    emailReady(c.env),
  ])
  const emails = Object.fromEntries(alerts.results.map((r) => [r.target, r.emails]))
  return c.json({
    alerts: [...ALERT_TEAMS.map((target) => ({ target, name: null, title: null })), ...leaders.results.map((l) => ({ target: `user:${l.id}`, name: l.name, title: l.title }))]
      .map((a) => ({ ...a, emails: emails[a.target] ?? '' })),
    settings: Object.fromEntries(results.map((r) => [r.key, r.value])),
    integrations: { gemini: Boolean(c.env.GEMINI_API_KEY), claude: Boolean(c.env.ANTHROPIC_API_KEY), email },
  })
})

const ALERT_TEAMS = ['hr', 'investigator', 'compliance']

async function alertTarget(env: Env, target: string): Promise<string> {
  if (ALERT_TEAMS.includes(target)) return target
  const id = /^user:(\d+)$/.exec(target)?.[1]
  if (!id || !(await env.DB.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'executive'").bind(Number(id)).first())) throw new HttpError(404, 'User not found')
  return target
}

// Who is emailed for a team or a leader: one or more addresses separated by commas. Empty goes back to the sign-in emails.
adminRoutes.put('/alerts/:target', async (c) => {
  const admin = requireRole(c, ['admin'])
  const target = await alertTarget(c.env, c.req.param('target'))
  const raw = (await c.req.json<{ emails?: string }>()).emails
  const list = [...new Set((typeof raw === 'string' ? raw : '').split(/[,;\s]+/).map((e) => e.toLowerCase()).filter(Boolean))]
  if (list.length > 10) throw new HttpError(400, 'Add at most 10 email addresses')
  if (list.some((e) => e.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))) throw new HttpError(400, 'Enter a valid email')
  if (list.length) await c.env.DB.prepare('INSERT OR REPLACE INTO alert_emails (target, emails) VALUES (?, ?)').bind(target, list.join(',')).run()
  else await c.env.DB.prepare('DELETE FROM alert_emails WHERE target = ?').bind(target).run()
  await audit(c.env, admin, 'setting_changed', 'setting', `alerts:${target}`, { emails: list })
  return c.json({ emails: list.join(',') })
})

adminRoutes.post('/alerts/:target/test', async (c) => {
  requireRole(c, ['admin'])
  const target = await alertTarget(c.env, c.req.param('target'))
  if (!(await emailReady(c.env))) throw new HttpError(409, 'The email service is not connected yet')
  const row = await c.env.DB.prepare('SELECT emails FROM alert_emails WHERE target = ?').bind(target).first<{ emails: string }>()
  if (!row) throw new HttpError(400, 'Save an email address first')
  const failed = (await Promise.all(row.emails.split(',').map((e) => sendEmail(c.env, e, 'VoiceUp: test email', 'Email alerts from VoiceUp reach this address.', { heading: 'Test email', text: 'Email alerts from VoiceUp reach this address.' })))).filter((x) => x !== null)
  if (failed.some((x) => x === 'E_RECIPIENT_NOT_ALLOWED' || x === 'E_RECIPIENT_PLAN_RESTRICTED')) throw new HttpError(409, 'This address is not confirmed in Cloudflare yet')
  if (failed.length) throw new HttpError(409, 'The email service did not accept the test email')
  return c.json({ ok: true })
})

adminRoutes.patch('/settings', async (c) => {
  const admin = requireRole(c, ['admin'])
  const body = await c.req.json<Record<string, unknown>>()
  if (body.company_name !== undefined) {
    const v = str(body.company_name, 'Company name', 2, 120)
    await c.env.DB.prepare("UPDATE system_settings SET value = ? WHERE key = 'company_name'").bind(v).run()
    await audit(c.env, admin, 'setting_changed', 'setting', 'company_name', { value: v })
  }
  return c.json({ ok: true })
})
