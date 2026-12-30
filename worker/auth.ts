import { Hono, type MiddlewareHandler } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import {
  type AppEnv, type Role, type User, HttpError, audit, clientKey, hashSecret,
  emailReady, newToken, rateLimit, sendEmail, str, verifySecret,
} from './lib'

const SESSION_COOKIE = 'wc_session'
const SESSION_TTL = 60 * 60 * 12 // 12 hours

export const sessionMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.set('user', null)
  const token = getCookie(c, SESSION_COOKIE)
  if (token) {
    const userId = await c.env.KV.get(`sess:${token}`)
    if (userId) {
      const user = await c.env.DB.prepare(
        'SELECT id, email, name, role, department_id, must_change_password FROM users WHERE id = ? AND active = 1',
      )
        .bind(Number(userId))
        .first<User>()
      c.set('user', user ?? null)
    }
  }
  await next()
}

export function requireUser(c: { get: (k: 'user') => User | null }): User {
  const user = c.get('user')
  if (!user) throw new HttpError(401, 'Sign in to continue')
  return user
}

export function requireRole(c: { get: (k: 'user') => User | null }, roles: Role[]): User {
  const user = requireUser(c)
  if (!roles.includes(user.role)) throw new HttpError(403, 'You do not have access to this')
  return user
}

export function validatePassword(pw: unknown): string {
  const p = str(pw, 'Password', 10, 200)
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) throw new HttpError(400, 'Password needs letters and numbers')
  return p
}

async function startSession(c: Parameters<MiddlewareHandler<AppEnv>>[0], userId: number) {
  const token = newToken()
  await c.env.KV.put(`sess:${token}`, String(userId), { expirationTtl: SESSION_TTL })
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: SESSION_TTL,
  })
}

export const authRoutes = new Hono<AppEnv>()

authRoutes.get('/me', (c) => c.json({ user: c.get('user') }))

authRoutes.post('/login', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>()
  const email = str(body.email, 'Email', 3, 200).toLowerCase()
  const password = str(body.password, 'Password', 1, 200)
  await rateLimit(c.env, `login:${await clientKey(c)}:${email}`, 8, 900)

  const row = await c.env.DB.prepare(
    'SELECT id, role, password_hash, active FROM users WHERE email = ?',
  )
    .bind(email)
    .first<{ id: number; role: Role; password_hash: string; active: number }>()
  const ok = row && row.active === 1 && (await verifySecret(password, row.password_hash))
  if (!ok) {
    await audit(c.env, { id: row?.id ?? null, role: row?.role ?? 'unknown' }, 'login_failed', 'user', row?.id ?? null, { email })
    throw new HttpError(401, 'Sign-in ID or password is incorrect')
  }
  await startSession(c, row.id)
  await audit(c.env, { id: row.id, role: row.role }, 'login', 'user', row.id)
  return c.json({ ok: true })
})

authRoutes.post('/logout', async (c) => {
  const token = getCookie(c, SESSION_COOKIE)
  if (token) await c.env.KV.delete(`sess:${token}`)
  deleteCookie(c, SESSION_COOKIE, { path: '/', secure: true })
  return c.json({ ok: true })
})

authRoutes.post('/change-password', async (c) => {
  const user = requireUser(c)
  const body = await c.req.json<{ current?: string; next?: string }>()
  const row = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(user.id).first<{ password_hash: string }>()
  if (!row || !(await verifySecret(str(body.current, 'Current password', 1, 200), row.password_hash))) {
    throw new HttpError(400, 'Current password is incorrect')
  }
  const next = validatePassword(body.next)
  await c.env.DB.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?')
    .bind(await hashSecret(next), user.id)
    .run()
  await audit(c.env, user, 'password_changed', 'user', user.id)
  return c.json({ ok: true })
})

// Password reset by email. Always answers the same way so it cannot be used to find accounts.
authRoutes.post('/forgot', async (c) => {
  const body = await c.req.json<{ email?: string }>()
  const email = str(body.email, 'Email', 3, 200).toLowerCase()
  await rateLimit(c.env, `forgot:${await clientKey(c)}`, 5, 3600)
  const row = await c.env.DB.prepare('SELECT id, role FROM users WHERE email = ? AND active = 1')
    .bind(email)
    .first<{ id: number; role: Role }>()
  const emailEnabled = await emailReady(c.env)
  if (row && emailEnabled) {
    const token = newToken()
    await c.env.KV.put(`reset:${token}`, String(row.id), { expirationTtl: 3600 })
    await sendEmail(
      c.env, email, 'Reset your VoiceUp password',
      `Use this link within one hour to set a new password:\n\n${c.env.APP_URL}/reset?token=${token}\n\nIf you did not ask for this, ignore this email.`,
      {
        heading: 'Reset your password',
        text: 'This link works for one hour. If you did not ask for this, ignore this email.',
        button: { label: 'Set a new password', url: `${c.env.APP_URL}/reset?token=${token}` },
      },
    )
    await audit(c.env, { id: row.id, role: row.role }, 'password_reset_requested', 'user', row.id)
  }
  return c.json({ ok: true, emailEnabled })
})

authRoutes.post('/reset', async (c) => {
  const body = await c.req.json<{ token?: string; password?: string }>()
  const token = str(body.token, 'Token', 10, 200)
  const userId = await c.env.KV.get(`reset:${token}`)
  if (!userId) throw new HttpError(400, 'This reset link has expired')
  const password = validatePassword(body.password)
  await c.env.DB.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?')
    .bind(await hashSecret(password), Number(userId))
    .run()
  await c.env.KV.delete(`reset:${token}`)
  await audit(c.env, { id: Number(userId), role: 'user' }, 'password_reset', 'user', Number(userId))
  return c.json({ ok: true })
})
