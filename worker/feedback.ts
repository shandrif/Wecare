import { Hono } from 'hono'
import { requireRole } from './auth'
import { type AppEnv, HttpError, audit, clientKey, rateLimit, str } from './lib'

// Positive feedback: what employees like about ½M. Separate from complaints: no case, no workflow.
export const FEEDBACK_TOPICS = ['manager', 'team', 'growth', 'pay', 'workplace', 'customers', 'other'] as const

export const feedbackRoutes = new Hono<AppEnv>()

feedbackRoutes.post('/', async (c) => {
  await rateLimit(c.env, `appreciation:${await clientKey(c)}`, 10, 3600)
  const body = await c.req.json<Record<string, unknown>>()
  const message = str(body.message, 'Your message', 5, 2000)
  const topic = (FEEDBACK_TOPICS as readonly string[]).includes(String(body.topic)) ? String(body.topic) : 'other'
  const name = typeof body.name === 'string' && body.name.trim() ? str(body.name, 'Name', 2, 120) : null
  let storeId: number | null = null
  if (body.store_id) {
    const s = await c.env.DB.prepare('SELECT id FROM stores WHERE id = ? AND active = 1').bind(Number(body.store_id)).first<{ id: number }>()
    if (!s) throw new HttpError(400, 'Choose your store')
    storeId = s.id
  }
  const res = await c.env.DB.prepare('INSERT INTO appreciations (message, topic, store_id, name) VALUES (?, ?, ?, ?)')
    .bind(message, topic, storeId, name).run()
  await audit(c.env, { id: null, role: 'anonymous' }, 'feedback_shared', 'appreciation', res.meta.last_row_id, { topic })
  return c.json({ ok: true }, 201)
})

// HR, Compliance, admins and senior leaders read it
feedbackRoutes.get('/', async (c) => {
  requireRole(c, ['hr', 'compliance', 'admin', 'executive'])
  const [rows, topics] = await Promise.all([
    c.env.DB.prepare(`SELECT a.id, a.message, a.topic, a.name, a.created_at, s.code AS store_code, s.name AS store_name, s.name_ar AS store_name_ar
      FROM appreciations a LEFT JOIN stores s ON s.id = a.store_id ORDER BY a.id DESC LIMIT 300`).all(),
    c.env.DB.prepare('SELECT topic, COUNT(*) AS n FROM appreciations GROUP BY topic ORDER BY n DESC').all(),
  ])
  return c.json({ feedback: rows.results, topics: topics.results })
})
