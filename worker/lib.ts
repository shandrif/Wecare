import { alertContent, emailHtml, type EmailContent } from './email'
import type { Context } from 'hono'

export type Role = 'employee' | 'investigator' | 'hr' | 'compliance' | 'admin' | 'executive'
// executive: a senior leader (CEO, COO, CHRO, Operations Director). Sees only complaints sent to them.
export const STAFF_ROLES: Role[] = ['investigator', 'hr', 'compliance', 'admin', 'executive']

export interface Env {
  DB: D1Database
  KV: KVNamespace
  FILES: R2Bucket
  ASSETS: Fetcher
  APP_URL: string
  EMAIL_FROM: string
  ANTHROPIC_API_KEY?: string
  GEMINI_API_KEY?: string
  GEMINI_MODEL?: string
  PROXY_KEY?: string
  /** Replaces PROXY_KEY. While both are set, both are accepted, so the connector can change over without downtime */
  PROXY_KEY_2?: string
}

export interface User {
  id: number
  email: string
  name: string
  role: Role
  department_id: number | null
  must_change_password: number
}

export type AppEnv = { Bindings: Env; Variables: { user: User | null } }
export type Ctx = Context<AppEnv>

export const STATUSES = [
  'submitted', 'under_review', 'assigned', 'investigation',
  'action_required', 'resolved', 'closed', 'reopened',
] as const
export type Status = (typeof STATUSES)[number]
export const OPEN_STATUSES: Status[] = ['submitted', 'under_review', 'assigned', 'investigation', 'action_required', 'reopened']

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
export function riskLevel(score: number): RiskLevel {
  if (score >= 9) return 'critical'
  if (score >= 7) return 'high'
  if (score >= 4) return 'medium'
  return 'low'
}
// Days a case may stay open before it counts as an SLA breach
export const SLA_DAYS: Record<RiskLevel, number> = { low: 14, medium: 7, high: 3, critical: 1 }

export class HttpError extends Error {
  constructor(public status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429, message: string) {
    super(message)
  }
}

// ---------- ids and tokens ----------

const ID_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
function randomFrom(alphabet: string, length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  // alphabet lengths used here are small enough that modulo bias is negligible for ids
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}
export const newComplaintId = () => `WC-${randomFrom(ID_ALPHABET, 8)}`

export function newToken(): string {
  return b64url(crypto.getRandomValues(new Uint8Array(32)))
}

function b64url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromB64url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
}

// ---------- password / PIN hashing (PBKDF2-SHA256) ----------

const PBKDF2_ITERATIONS = 100_000 // Workers caps PBKDF2 at 100k iterations

async function pbkdf2(secret: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
  return new Uint8Array(bits)
}

export async function hashSecret(secret: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await pbkdf2(secret, salt, PBKDF2_ITERATIONS)
  return `pbkdf2$${PBKDF2_ITERATIONS}$${b64url(salt)}$${b64url(hash)}`
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split('$')
  if (scheme !== 'pbkdf2' || !salt || !hash) return false
  const actual = await pbkdf2(secret, fromB64url(salt), Number(iter))
  const expected = fromB64url(hash)
  if (actual.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i]
  return diff === 0
}

// ---------- rate limiting (KV fixed window) ----------

export async function rateLimit(env: Env, key: string, limit: number, windowSeconds: number): Promise<void> {
  const k = `rl:${key}`
  const count = Number((await env.KV.get(k)) ?? 0)
  if (count >= limit) throw new HttpError(429, 'Too many attempts. Try again later')
  await env.KV.put(k, String(count + 1), { expirationTtl: Math.max(60, windowSeconds) })
}

export async function clientKey(c: Ctx): Promise<string> {
  // The IP is only used, hashed, as a short-lived rate-limit key. It is never stored with a complaint.
  // Behind the custom-domain proxy every request comes from the proxy, so it passes the visitor's IP along.
  // Trust that header only when the proxy also sends the shared key.
  const viaProxy = isProxyKey(c.env, c.req.header('x-wecare-proxy-key'))
  const ip = (viaProxy ? c.req.header('x-wecare-client-ip') : null) || c.req.header('cf-connecting-ip') || 'local'
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip))
  return b64url(new Uint8Array(digest)).slice(0, 16)
}

// ---------- audit, events, notifications ----------

export async function audit(
  env: Env,
  actor: { id: number | null; role: string },
  action: string,
  entity: string,
  entityId: string | number | null,
  detail?: Record<string, unknown>,
): Promise<void> {
  await env.DB.prepare(
    'INSERT INTO audit_logs (actor_id, actor_role, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(actor.id, actor.role, action, entity, entityId === null ? null : String(entityId), detail ? JSON.stringify(detail) : null)
    .run()
}

export const actorOf = (user: User | null) => (user ? { id: user.id, role: user.role } : { id: null, role: 'anonymous' })

export async function addEvent(
  env: Env,
  complaintId: string,
  type: string,
  opts: { status?: string; note?: string; visible?: boolean } = {},
): Promise<void> {
  await env.DB.prepare('INSERT INTO complaint_events (complaint_id, type, status, note, visible) VALUES (?, ?, ?, ?, ?)')
    .bind(complaintId, type, opts.status ?? null, opts.note ?? null, opts.visible === false ? 0 : 1)
    .run()
}

export async function notify(
  env: Env,
  userIds: number[],
  title: string,
  body: string,
  link: string | null,
  emailTitle = title,
): Promise<void> {
  const ids = [...new Set(userIds)]
  if (!ids.length) return
  await env.DB.batch(
    ids.map((id) =>
      env.DB.prepare('INSERT INTO notifications (user_id, title, body, link) VALUES (?, ?, ?, ?)').bind(id, title, body, link),
    ),
  )
  if (!emailSetUp(env)) return
  // The address set for a team or leader in Settings is used instead of the sign-in email
  const { results } = await env.DB.prepare(
    `SELECT DISTINCT COALESCE(a.emails, u.email) AS emails FROM users u
     LEFT JOIN alert_emails a ON a.target = CASE WHEN u.role = 'executive' THEN 'user:' || u.id ELSE u.role END
     WHERE u.active = 1 AND u.id IN (${ids.map(() => '?').join(',')})`,
  )
    .bind(...ids)
    .all<{ emails: string }>()
  const url = link && env.APP_URL ? `${env.APP_URL}${link}` : env.APP_URL
  const to = [...new Set(results.flatMap((r) => r.emails.split(',')))]
  // Complaint details stay in VoiceUp: the email carries only the complaint number and a link
  await Promise.all(to.map((e) => sendEmail(env, e, `VoiceUp: ${emailTitle}`, `${emailTitle}\n\nSign in to VoiceUp to read it:\n${url}`, alertContent(emailTitle, url ?? ''))))
}

export const isProxyKey = (env: Env, key: string | null | undefined): boolean => Boolean(key) && (key === env.PROXY_KEY || key === env.PROXY_KEY_2)
const proxyKey = (env: Env) => env.PROXY_KEY_2 || env.PROXY_KEY

const emailSetUp = (env: Env) => Boolean(env.EMAIL_FROM && proxyKey(env) && env.APP_URL)

// The domain is in another Cloudflare account, so proxy/worker.js there sends the emails for us
const connector = (env: Env, init: RequestInit = {}) => fetch(`${env.APP_URL}/__voiceup/email`, {
  ...init, headers: { 'x-wecare-proxy-key': proxyKey(env)!, 'content-type': 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(8000),
}).then((res) => res.json<{ ready?: boolean; sent?: boolean; code?: string; message?: string }>())

/** Asks the connector whether it can send. False until its EMAIL binding is added */
export async function emailReady(env: Env): Promise<boolean> {
  return emailSetUp(env) && (await connector(env).catch(() => null))?.ready === true
}

/** Null when sent, otherwise the reason. Never throws: a failed email must not undo what the user did */
export async function sendEmail(env: Env, to: string, subject: string, text: string, content: EmailContent): Promise<string | null> {
  if (!emailSetUp(env)) return 'NOT_SET_UP'
  const res = await connector(env, { method: 'POST', body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text, html: emailHtml(content, env.APP_URL!) }) })
    .catch((e) => ({ sent: false, code: 'UNREACHABLE', message: String(e) }))
  if (res.sent === true) return null
  console.error('email not sent', res.code, res.message)
  return res.code ?? 'FAILED'
}

export async function usersWithRole(env: Env, roles: Role[]): Promise<number[]> {
  const { results } = await env.DB.prepare(
    `SELECT id FROM users WHERE active = 1 AND role IN (${roles.map(() => '?').join(',')})`,
  )
    .bind(...roles)
    .all<{ id: number }>()
  return results.map((r) => r.id)
}

export async function getSetting(env: Env, key: string): Promise<string | null> {
  const row = await env.DB.prepare('SELECT value FROM system_settings WHERE key = ?').bind(key).first<{ value: string }>()
  return row?.value ?? null
}

// ---------- input helpers ----------

export function str(v: unknown, field: string, min: number, max: number): string {
  if (typeof v !== 'string') throw new HttpError(400, `${field} is required`)
  const s = v.trim()
  if (s.length < min) throw new HttpError(400, min <= 1 ? `${field} is required` : `${field} must be at least ${min} characters`)
  if (s.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`)
  return s
}

export function lines(text: string | null): string[] {
  return (text ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
}

/** An employee ID reduced to a matching key: "e-1042" and "E1042" are the same employee */
export const employeeKey = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '')

// A person's name reduced to a matching key: case, Arabic letter forms, titles, spacing and punctuation
// are ignored, so "Mr. Saad Al-Harbi" and "saad alharbi" count as the same person.
const NAME_TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'eng', 'sir', 'madam', 'السيد', 'السيده', 'الاستاذ', 'الاستاذه', 'استاذ', 'استاذه', 'المهندس', 'الدكتور'])
export function nameKey(name: string): string {
  return name.normalize('NFKC').toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    .split(' ').filter((w) => w && !NAME_TITLES.has(w)).join('')
}
