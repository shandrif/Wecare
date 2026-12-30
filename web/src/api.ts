import { reactive } from 'vue'
import { intlLocale, ts } from './i18n'

export type Role = 'employee' | 'investigator' | 'hr' | 'compliance' | 'admin' | 'executive'
export interface User { id: number; email: string; name: string; role: Role; department_id: number | null; must_change_password: number }

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'x-wecare': '1' }
  let payload: BodyInit | undefined
  if (body instanceof FormData) payload = body
  else if (body !== undefined) { payload = JSON.stringify(body); headers['content-type'] = 'application/json' }
  const res = await fetch(`/api${path}`, { method, headers, body: payload, credentials: 'same-origin' })
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null
  if (!res.ok) throw new ApiError(res.status, ts(data?.error ?? 'Something went wrong. Try again'))
  return data as T
}

export const session = reactive<{ user: User | null; loaded: boolean }>({ user: null, loaded: false })

export async function loadSession() {
  clearCache()
  const { user } = await api<{ user: User | null }>('GET', '/auth/me')
  session.user = user
  session.loaded = true
}

export const ROLE_LABEL: Record<Role, string> = {
  employee: 'Employee', investigator: 'Investigator', hr: 'HR officer', compliance: 'Compliance officer', admin: 'Super admin', executive: 'Leadership',
}

export function homeFor(role: Role): string {
  if (role === 'employee') return '/my'
  return '/cases'
}

export const STATUS_LABEL: Record<string, string> = {
  submitted: 'Submitted', under_review: 'Under review', assigned: 'Assigned', investigation: 'Investigation',
  action_required: 'Action required', resolved: 'Resolved', closed: 'Closed', reopened: 'Reopened',
}

// The teams a case moves between
export const TEAM_LABEL: Record<string, string> = { hr: 'HR', investigator: 'Investigation', compliance: 'Compliance' }
/** Who a case can be with: a team, the leaders it was sent to, or the CHRO for the final close */
export const HOLDER_LABEL: Record<string, string> = { ...TEAM_LABEL, leadership: 'Leadership', chro: 'CHRO' }

export const SENDER_LABEL: Record<string, string> = {
  reporter: 'Reporter', investigator: 'Investigator', hr: 'HR', compliance: 'Compliance', admin: 'Admin', executive: 'Leadership',
}

// D1 stores UTC as "YYYY-MM-DD HH:MM:SS"
export function parseUtc(s: string): Date { return new Date(s.replace(' ', 'T') + 'Z') }

export function fmtDate(s: string | null | undefined): string {
  if (!s) return ''
  return parseUtc(s).toLocaleDateString(intlLocale.value, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function fmtDateTime(s: string | null | undefined): string {
  if (!s) return ''
  return parseUtc(s).toLocaleString(intlLocale.value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function ageDays(s: string): number {
  return Math.floor((Date.now() - parseUtc(s).getTime()) / 86_400_000)
}

export function fmtSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

// Last response per GET path, so revisiting a list or case shows at once while fresh data loads
const cache = new Map<string, unknown>()
export function cached<T = any>(path: string): T | undefined { return cache.get(path) as T | undefined }
export async function fetchCached<T = any>(path: string): Promise<T> {
  const data = await api<T>('GET', path)
  // Unchanged answer: hand back the object already on screen so nothing re-renders
  const old = cache.get(path)
  if (old !== undefined && JSON.stringify(old) === JSON.stringify(data)) return old as T
  cache.set(path, data)
  if (cache.size > 60) cache.delete(cache.keys().next().value!)
  return data
}
// Warm the cache before a click lands (hover or touch start)
const inflight = new Set<string>()
export function prefetch(path: string) {
  if (cache.has(path) || inflight.has(path)) return
  inflight.add(path)
  // Marked as a prefetch so the server does not record a case view nobody made
  api('GET', path + (path.includes('?') ? '&' : '?') + 'prefetch=1')
    .then((data) => cache.set(path, data)).catch(() => {}).finally(() => inflight.delete(path))
}
// Signed-out or another user: forget everything the last person loaded
export function clearCache() { cache.clear() }

/** Leaders a complaint went straight to, e.g. "CEO, COO" */
export function leaderList(list: { name: string; title: string | null }[] | null | undefined, tr: (s: string) => string): string {
  return (list ?? []).map((l) => (l.title ? tr(l.title) : l.name)).join(', ')
}
