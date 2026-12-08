// Fills the LOCAL database with demo users and complaints for trying the app.
// Never run against production. Usage: node scripts/seed-demo.mjs (with wrangler dev running)
import { execFileSync } from 'node:child_process'

const BASE = 'http://localhost:8787'
const PW = 'Demo-password-2026'
const d1 = (sql) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'wecare-db', '--local', '--command', sql], { stdio: 'ignore' })

async function client(email, password) {
  let cookie = ''
  const req = async (method, path, body) => {
    const res = await fetch(BASE + '/api' + path, {
      method,
      headers: { 'x-wecare': '1', 'content-type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const set = res.headers.getSetCookie().find((c) => c.startsWith('wc_session='))
    if (set) cookie = set.split(';')[0]
    const data = await res.json()
    if (!res.ok) throw new Error(`${method} ${path}: ${data.error}`)
    return data
  }
  if (email) await req('POST', '/auth/login', { email, password })
  return req
}

const out = execFileSync('node', ['scripts/create-admin.mjs', 'admin@wecare.example', 'Huda Al-Mutairi'], { encoding: 'utf8' })
const adminPw = out.match(/password: (\S+)/)[1]
d1(`UPDATE users SET must_change_password = 0 WHERE email = 'admin@wecare.example'`)
const admin = await client('admin@wecare.example', adminPw)

const people = [
  ['noura@wecare.example', 'Noura Al-Harbi', 'hr', 1],
  ['faisal@wecare.example', 'Faisal Al-Qahtani', 'investigator', 1],
  ['omar@wecare.example', 'Omar Haddad', 'investigator', 1],
  ['sara@wecare.example', 'Sara Al-Otaibi', 'compliance', 6],
  ['ahmed@wecare.example', 'Ahmed Siddiqui', 'employee', 3],
  ['lina@wecare.example', 'Lina Farouk', 'employee', 4],
  ['khalid@wecare.example', 'Khalid Al-Shehri', 'employee', 2],
]
const ids = {}
for (const [email, name, role, dept] of people) {
  const r = await admin('POST', '/admin/users', { email, name, role, password: PW, department_id: dept })
  ids[email] = r.id
}
d1(`UPDATE users SET must_change_password = 0`)

const complaints = [
  ['ahmed', 'Overtime hours missing from salary', 'overtime', 3, 'In October I worked about 62 hours a week during the stock count. The overtime hours were approved by my supervisor but none of the overtime was paid in my salary.', 12],
  ['anon', 'Supervisor makes comments about my appearance', 'management-conduct', 3, 'My shift supervisor keeps making comments about my body in front of others and touched my arm after I asked him to stop. This has happened for about a month.', 9],
  ['lina', 'Annual leave refused again', 'annual-leave', 4, 'I asked for my annual leave in December. My manager refused and said nobody from sales can take leave in Q4. This is the second year in a row and I still have 34 days of leave.', 20],
  ['anon', 'Salary delayed three weeks', 'wages', 3, 'Our salary for last month arrived three weeks late. Several of us in the warehouse had the same delay and nobody explained why.', 6],
  ['khalid', 'Final settlement not paid', 'end-of-service', 2, 'My colleague resigned 5 weeks ago and still has not received the end of service settlement. Finance says it is waiting for approval.', 30],
  ['anon', 'Forklift operating without safety checks', 'safety', 3, 'The forklift in bay 4 has a broken brake light and the operators are not given helmets. Someone almost fell last week near the loading dock.', 2],
  ['ahmed', 'Night shift roster changed without notice', 'work-schedule', 3, 'The roster was changed the night before and I was moved to night shift for two weeks. There was no break schedule for the 10 hour shift.', 15],
  ['lina', 'Passed over for promotion', 'discrimination', 4, 'I was told the team lead role should go to a man because clients prefer it. My performance reviews are the strongest in the team.', 40],
  ['anon', 'Passport held by the company', 'contract-documents', 3, 'The site office still holds my passport since I joined and will not return it when I ask.', 25],
  ['khalid', 'Deduction from salary without reason', 'wages', 2, 'A deduction of 750 SAR appeared on my payslip with no explanation and no warning.', 50],
  ['anon', 'Parking near the office', 'general', 1, 'The suggestion is to open the second parking area for staff because many employees arrive late looking for a space.', 60],
  ['ahmed', 'Unpaid overtime during Ramadan', 'overtime', 3, 'During Ramadan our shift was 8 hours instead of 6 and the extra hours were not paid.', 70],
  ['lina', 'Manager shouts at the team', 'management-conduct', 4, 'Our sales manager shouts at people in meetings and calls them useless in front of clients.', 35],
]

const anon = await client()
const users = { ahmed: await client('ahmed@wecare.example', PW), lina: await client('lina@wecare.example', PW), khalid: await client('khalid@wecare.example', PW) }
const filed = []
// Spread complaints over real stores, with a few hotspots so the area manager view has something to show
const { stores } = await anon('GET', '/meta')
const STORE_CODES = ['B25', 'B25', 'B47', 'B01', 'B78', 'B47', 'B55', 'B25', 'B27', 'B74', 'B37', 'B47', 'B13']
const PEOPLE = { anon: ['Yousef Alharbi', '40318'], ahmed: ['Ahmed Alqahtani', '20417'], lina: ['Lina Saleh', '31188'], khalid: ['Khalid Omar', '27750'] }
for (const [i, [who, title, category, dept, description, daysAgo]] of complaints.entries()) {
  const code = STORE_CODES[i % STORE_CODES.length]
  const store = stores.find((s) => s.code === code)
  const [reporter_name, employee_no] = PEOPLE[who]
  const body = { title, category, department_id: dept, description, store_id: store.id, reporter_name, employee_no }
  const r = who === 'anon' ? await anon('POST', '/complaints/anonymous', body) : await users[who]('POST', '/my', body)
  filed.push({ id: r.id, daysAgo })
}
await new Promise((r) => setTimeout(r, 2500))

// Backdate, and move older cases along so the dashboard has history
for (const { id, daysAgo } of filed) {
  d1(`UPDATE complaints SET created_at = datetime('now', '-${daysAgo} days'), escalated_to = CASE WHEN risk_level = 'critical' THEN escalated_to ELSE NULL END WHERE id = '${id}';
      UPDATE complaint_events SET created_at = datetime('now', '-${daysAgo} days') WHERE complaint_id = '${id}' AND type = 'created'`)
}
const hr = await client('noura@wecare.example', PW)
const [c0, c1, c2, c3, c4, , c6, , , c9, c10, c11, c12] = filed
await hr('PATCH', `/complaints/${c0.id}/assign`, { investigator_id: ids['faisal@wecare.example'] })
await hr('POST', `/complaints/${c0.id}/messages`, { body: 'Thank you. Can you share the dates of the weeks with overtime?' })
await hr('PATCH', `/complaints/${c1.id}/assign`, { investigator_id: ids['omar@wecare.example'] })
await hr('PATCH', `/complaints/${c1.id}/status`, { status: 'investigation' })
await hr('PATCH', `/complaints/${c2.id}/status`, { status: 'under_review' })
await hr('PATCH', `/complaints/${c3.id}/status`, { status: 'under_review' })
await hr('PATCH', `/complaints/${c4.id}/status`, { status: 'action_required', note: 'Finance to release the settlement' })
await hr('PATCH', `/complaints/${c6.id}/status`, { status: 'resolved', note: 'Roster corrected and breaks scheduled' })
for (const c of [c9, c10, c11]) await hr('PATCH', `/complaints/${c.id}/status`, { status: 'closed' })
await hr('PATCH', `/complaints/${c12.id}/status`, { status: 'resolved' })
d1(`UPDATE complaints SET resolved_at = datetime(created_at, '+' || (abs(random()) % 12 + 4) || ' days') WHERE resolved_at IS NOT NULL`)
await fetch(`${BASE}/cdn-cgi/local/explorer/api/local/scheduled?worker=wecare`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cron: '15 * * * *' }) })

console.log(`Demo data ready. Sign in as admin@wecare.example / ${adminPw}, or noura@ (HR), faisal@ (investigator), sara@ (compliance), ahmed@ (employee) with ${PW}`)
