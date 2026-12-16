import { Hono } from 'hono'
import { requireRole } from './auth'
import { analyze } from './engine'
import { type AppEnv, type Env, OPEN_STATUSES, SLA_DAYS, addEvent, audit, notify, str, usersWithRole } from './lib'

const OPEN_SQL = `(${OPEN_STATUSES.map((s) => `'${s}'`).join(',')})`
// Breach = still open past the SLA for its risk level
const BREACH_SQL = `c.status IN ${OPEN_SQL} AND julianday('now') - julianday(c.created_at) > CASE c.risk_level
  WHEN 'critical' THEN ${SLA_DAYS.critical} WHEN 'high' THEN ${SLA_DAYS.high} WHEN 'medium' THEN ${SLA_DAYS.medium} ELSE ${SLA_DAYS.low} END`

export const HEATMAP_GROUPS = ['Payroll', 'Leave', 'Management', 'Harassment', 'Safety', 'Other']

export async function dashboard(env: Env, role?: string) {
  const kpi = await env.DB.prepare(`SELECT
      SUM(CASE WHEN status IN ${OPEN_SQL} THEN 1 ELSE 0 END) AS open,
      SUM(CASE WHEN status IN ('resolved','closed') THEN 1 ELSE 0 END) AS closed,
      AVG(CASE WHEN resolved_at IS NOT NULL THEN julianday(resolved_at) - julianday(created_at) END) AS avg_resolution_days,
      SUM(CASE WHEN status IN ${OPEN_SQL} AND risk_level = 'high' THEN 1 ELSE 0 END) AS high_open,
      SUM(CASE WHEN status IN ${OPEN_SQL} AND risk_level = 'critical' THEN 1 ELSE 0 END) AS critical_open,
      SUM(CASE WHEN reopen_count > 0 THEN 1 ELSE 0 END) AS reopened,
      SUM(CASE WHEN status = 'submitted' AND julianday('now') - julianday(created_at) > 2 THEN 1 ELSE 0 END) AS pending_untriaged
    FROM team_complaints`).first<Record<string, number | null>>()

  const breaches = await env.DB.prepare(`SELECT COUNT(*) AS n FROM team_complaints c WHERE ${BREACH_SQL}`).first<{ n: number }>()

  // Repeated violations: the same topic group at the same store three or more times in 90 days
  const { results: repeated } = await env.DB.prepare(`SELECT t.heatmap_group AS grp, s.code AS store_code, s.name AS store_name, s.name_ar AS store_name_ar,
        s.area_manager, COUNT(*) AS n
      FROM team_complaints c JOIN labor_topics t ON t.slug = COALESCE((SELECT a.category FROM compliance_analysis a WHERE a.complaint_id = c.id), c.category)
      JOIN stores s ON s.id = c.store_id
      WHERE julianday('now') - julianday(c.created_at) <= 90
      GROUP BY grp, s.id HAVING n >= 3 ORDER BY n DESC`).all()

  // Heatmap: topic group against regional manager, area manager or department, last 180 days
  const heat = (key: string, keyAr: string, join: string) => env.DB.prepare(`SELECT t.heatmap_group AS grp, ${key} AS col, ${keyAr} AS col_ar, COUNT(*) AS n,
        MAX(CASE c.risk_level WHEN 'critical' THEN 4 WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END) AS worst
      FROM team_complaints c JOIN labor_topics t ON t.slug = COALESCE((SELECT a.category FROM compliance_analysis a WHERE a.complaint_id = c.id), c.category)
      ${join}
      WHERE julianday('now') - julianday(c.created_at) <= 180
      GROUP BY grp, col`).all()
  const storeJoin = 'JOIN stores s ON s.id = c.store_id'
  const [byRom, byAm, byDept] = await Promise.all([
    heat('s.regional_manager', 'NULL', storeJoin),
    heat('s.area_manager', 'NULL', storeJoin),
    heat("COALESCE(d.name, 'No department')", 'MAX(d.name_ar)', 'LEFT JOIN departments d ON d.id = c.department_id'),
  ])

  // Compliance by the operations hierarchy: every active store counts, even with no complaints
  const { results: managers } = await env.DB.prepare(`SELECT s.regional_manager AS rom, s.area_manager AS am, COUNT(DISTINCT s.id) AS stores,
        COUNT(c.id) AS total,
        SUM(CASE WHEN c.status IN ${OPEN_SQL} THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN c.status IN ${OPEN_SQL} AND c.risk_level IN ('high','critical') THEN 1 ELSE 0 END) AS serious_open,
        SUM(CASE WHEN ${BREACH_SQL} THEN 1 ELSE 0 END) AS breaches,
        AVG(CASE WHEN c.resolved_at IS NOT NULL THEN julianday(c.resolved_at) - julianday(c.created_at) END) AS avg_days
      FROM stores s LEFT JOIN team_complaints c ON c.store_id = s.id AND julianday('now') - julianday(c.created_at) <= 180
      WHERE s.active = 1
      GROUP BY s.regional_manager, s.area_manager
      ORDER BY s.regional_manager, serious_open DESC, total DESC`).all()

  const { results: topStores } = await env.DB.prepare(`SELECT s.id, s.code, s.name, s.name_ar, s.city, s.area_manager, s.regional_manager,
        COUNT(*) AS total,
        SUM(CASE WHEN c.status IN ${OPEN_SQL} THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN c.status IN ${OPEN_SQL} AND c.risk_level IN ('high','critical') THEN 1 ELSE 0 END) AS serious_open
      FROM team_complaints c JOIN stores s ON s.id = c.store_id
      WHERE julianday('now') - julianday(c.created_at) <= 180
      GROUP BY s.id ORDER BY total DESC, serious_open DESC LIMIT 8`).all()

  const { results: byStatus } = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM team_complaints GROUP BY status').all()

  // For the admin only: people the complaints are about who are named in two or more complaints
  const repeatPeople = role !== 'admin' ? [] : (await env.DB.prepare(`WITH q AS (
        SELECT complaint_id, name_key, MAX(name) AS name, MAX(role) AS role FROM complaint_people WHERE relation = 'involved' GROUP BY complaint_id, name_key)
      SELECT q.name_key, MAX(q.name) AS name, COUNT(*) AS n,
        SUM(CASE WHEN c.status IN ${OPEN_SQL} THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN c.risk_level IN ('high','critical') THEN 1 ELSE 0 END) AS serious,
        GROUP_CONCAT(DISTINCT q.role) AS roles, GROUP_CONCAT(DISTINCT s.code) AS stores, GROUP_CONCAT(c.id) AS ids
      FROM q JOIN team_complaints c ON c.id = q.complaint_id LEFT JOIN stores s ON s.id = c.store_id
      GROUP BY q.name_key HAVING n >= 2 ORDER BY n DESC, serious DESC LIMIT 20`).all()).results

  // Compliance score: start at 100 and subtract capped penalties. Each penalty is shown in the UI.
  const avg = kpi?.avg_resolution_days ?? 0
  const penalties = [
    { label: 'SLA breaches', value: Math.min(30, (breaches?.n ?? 0) * 5), detail: `${breaches?.n ?? 0} open past SLA, 5 points each` },
    { label: 'Open critical cases', value: Math.min(24, (kpi?.critical_open ?? 0) * 8), detail: `${kpi?.critical_open ?? 0} open, 8 points each` },
    { label: 'Repeated violations', value: Math.min(20, repeated.length * 5), detail: `${repeated.length} store and topic pairs, 5 points each` },
    { label: 'Pending complaints', value: Math.min(10, (kpi?.pending_untriaged ?? 0) * 2), detail: `${kpi?.pending_untriaged ?? 0} untriaged after 2 days, 2 points each` },
    { label: 'Resolution time', value: Math.min(16, Math.max(0, Math.round(avg - 14))), detail: `Average ${avg.toFixed(1)} days, 1 point per day over 14` },
  ]
  const score = Math.max(0, 100 - penalties.reduce((s, p) => s + p.value, 0))

  return {
    kpis: {
      open: kpi?.open ?? 0, closed: kpi?.closed ?? 0, avg_resolution_days: avg ? Number(avg.toFixed(1)) : null,
      high_open: kpi?.high_open ?? 0, critical_open: kpi?.critical_open ?? 0, reopened: kpi?.reopened ?? 0,
      sla_breaches: breaches?.n ?? 0,
    },
    compliance: { score, penalties },
    heatmap: { groups: HEATMAP_GROUPS, cells: { rom: byRom.results, am: byAm.results, department: byDept.results } },
    managers,
    top_stores: topStores,
    repeated,
    by_status: byStatus,
    repeat_people: repeatPeople,
  }
}

/** Hourly job: apply the escalation rules to open cases. */
export async function runEscalations(env: Env): Promise<number> {
  const rules = [
    { level: 'medium', days: 7, to: 'hr_manager', roles: ['hr'] as const, label: 'HR Manager' },
    { level: 'high', days: 3, to: 'compliance', roles: ['compliance'] as const, label: 'Compliance Officer' },
  ]
  let count = 0
  for (const rule of rules) {
    const { results } = await env.DB.prepare(`SELECT id, title FROM team_complaints
      WHERE risk_level = ? AND status IN ${OPEN_SQL} AND escalated_to IS NULL
      AND julianday('now') - julianday(created_at) > ?`).bind(rule.level, rule.days).all<{ id: string; title: string }>()
    for (const c of results) {
      await env.DB.prepare("UPDATE complaints SET escalated_to = ?, escalated_at = datetime('now') WHERE id = ?").bind(rule.to, c.id).run()
      await addEvent(env, c.id, 'escalated', { note: `Open more than ${rule.days} days at ${rule.level} risk: escalated to ${rule.label}`, visible: false })
      await audit(env, { id: null, role: 'system' }, 'escalated', 'complaint', c.id, { to: rule.to })
      await notify(env, await usersWithRole(env, [...rule.roles]), `Escalated: ${c.id}`, `${c.title}. Open more than ${rule.days} days`, `/cases/${c.id}`)
      count++
    }
  }
  return count
}

export const insightRoutes = new Hono<AppEnv>()

insightRoutes.get('/dashboard', async (c) => {
  const user = requireRole(c, ['hr', 'compliance', 'admin'])
  return c.json(await dashboard(c.env, user.role))
})

// AI compliance assistant: classify a described situation without creating a case
insightRoutes.post('/compliance/assistant', async (c) => {
  const user = requireRole(c, ['hr', 'compliance', 'admin'])
  const text = str((await c.req.json<{ text?: string }>()).text, 'Description', 10, 4000)
  const a = await analyze(c.env, text, null)
  const topic = await c.env.DB.prepare('SELECT topic_name, topic_name_ar FROM labor_topics WHERE slug = ?').bind(a.category).first<{ topic_name: string; topic_name_ar: string | null }>()
  await audit(c.env, user, 'assistant_used', 'assistant', null, { source: a.source })
  return c.json({ ...a, category_name: topic?.topic_name, category_name_ar: topic?.topic_name_ar })
})

insightRoutes.get('/notifications', async (c) => {
  const user = requireRole(c, ['employee', 'investigator', 'hr', 'compliance', 'admin', 'executive'])
  const { results } = await c.env.DB.prepare(
    'SELECT id, title, body, link, read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30',
  ).bind(user.id).all()
  return c.json({ notifications: results })
})

insightRoutes.post('/notifications/read', async (c) => {
  const user = requireRole(c, ['employee', 'investigator', 'hr', 'compliance', 'admin', 'executive'])
  await c.env.DB.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').bind(user.id).run()
  return c.json({ ok: true })
})
