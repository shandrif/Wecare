// End-to-end API checks against a running local Worker:
//   npx wrangler dev --port 8787   (in another terminal)
//   npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

const BASE = process.env.BASE_URL ?? 'http://localhost:8787'
const run = Date.now().toString(36)

function d1(sql) {
  return execFileSync('npx', ['wrangler', 'd1', 'execute', 'wecare-db', '--local', '--json', '--command', sql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

class Client {
  cookies = new Map()
  async req(method, path, body, { raw = false, headers = {} } = {}) {
    const h = { 'x-wecare': '1', ...headers }
    if (this.cookies.size) h.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ')
    let payload
    if (body instanceof FormData) payload = body
    else if (body !== undefined) { payload = JSON.stringify(body); h['content-type'] = 'application/json' }
    const res = await fetch(BASE + path, { method, headers: h, body: payload })
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';')
      const [k, v] = pair.split('=')
      if (v) this.cookies.set(k, v); else this.cookies.delete(k)
    }
    if (raw) return res
    const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text()
    return { status: res.status, data }
  }
}

async function login(email, password) {
  const c = new Client()
  const r = await c.req('POST', '/api/auth/login', { email, password })
  assert.equal(r.status, 200, `login ${email}: ${JSON.stringify(r.data)}`)
  return c
}

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function clearRateLimits() {
  const keys = JSON.parse(execFileSync('npx', ['wrangler', 'kv', 'key', 'list', '--binding', 'KV', '--local', '--prefix', 'rl:'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  for (const { name } of keys) execFileSync('npx', ['wrangler', 'kv', 'key', 'delete', '--binding', 'KV', '--local', name], { stdio: 'ignore' })
}

test('grievance workflow', async (t) => {
  clearRateLimits()
  const out = execFileSync('node', ['scripts/create-admin.mjs', `admin-${run}@example.com`, 'Test Admin'], { encoding: 'utf8' })
  const adminPw = out.match(/password: (\S+)/)[1]
  const admin = await login(`admin-${run}@example.com`, adminPw)
  const pw = 'Passw0rd-long-enough'
  const ids = {}
  for (const role of ['employee', 'investigator', 'hr', 'compliance']) {
    const r = await admin.req('POST', '/api/admin/users', { email: `${role}-${run}@example.com`, name: `Test ${role}`, role, password: pw, department_id: 3 })
    assert.equal(r.status, 201)
    ids[role] = r.data.id
  }
  const employee = await login(`employee-${run}@example.com`, pw)
  const hr = await login(`hr-${run}@example.com`, pw)
  const investigator = await login(`investigator-${run}@example.com`, pw)
  const compliance = await login(`compliance-${run}@example.com`, pw)
  const leader = async (title) => {
    const r = await admin.req('POST', '/api/admin/users', { email: `${title.toLowerCase()}-${run}@example.com`, name: `Test ${title}`, role: 'executive', title, password: pw })
    assert.equal(r.status, 201)
    return { id: r.data.id, client: await login(`${title.toLowerCase()}-${run}@example.com`, pw) }
  }
  const chroUser = await leader('CHRO')
  const ceoUser = await leader('CEO')
  const chro = chroUser.client, ceo = ceoUser.client

  await t.test('mutations without the X-WeCare header are refused', async () => {
    const res = await fetch(`${BASE}/api/auth/login`, { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } })
    assert.equal(res.status, 403)
  })

  const meta = await new Client().req('GET', '/api/meta')
  const store = meta.data.stores.find((x) => x.code === 'B01')
  const who = { reporter_name: 'Sara Test', employee_no: 'E-1042', store_id: store.id }
  // A message to leadership needs every personal detail. A new person per run, because the CEO limit lasts a year
  const direct = { ...who, reporter_name: `Direct ${run}`, employee_no: `D-${run}`, phone: '+966 55 123 4567' }

  let caseId
  await t.test('employee files a complaint and the engine scores it', async () => {
    const r = await employee.req('POST', '/api/my', {
      ...who, title: 'Manager comments in meetings', category: 'management-conduct', department_id: 3,
      description: 'My supervisor keeps making comments about my body and touched my shoulder after I asked him to stop. It happens weekly.',
    })
    assert.equal(r.status, 201)
    caseId = r.data.id
    assert.match(caseId, /^WC-[2-9A-Z]{8}$/)
    let view
    for (let i = 0; i < 20; i++) {
      view = (await hr.req('GET', `/api/complaints/${caseId}`)).data
      if (view.analysis) break
      await wait(250)
    }
    assert.equal(view.analysis.source, 'rules')
    assert.equal(view.risk_level, 'critical', 'harassment wording outranks the chosen category')
    assert.ok(view.topics.some((x) => x.slug === 'harassment'))
    assert.equal(view.topics[0].legal_reference, undefined, 'HR does not see legal references')
    const cv = (await compliance.req('GET', `/api/complaints/${caseId}`)).data
    assert.ok(cv.topics.some((x) => x.legal_reference), 'compliance sees legal references')
    assert.equal(cv.escalated_to, 'compliance_head', 'critical cases escalate immediately')
  })

  await t.test('employee view hides risk, analysis and internal notes', async () => {
    await hr.req('POST', `/api/complaints/${caseId}/messages`, { body: 'Internal: check CCTV', internal: true })
    await hr.req('POST', `/api/complaints/${caseId}/messages`, { body: 'Could you share the dates this happened?' })
    const r = await employee.req('GET', `/api/my/${caseId}`)
    assert.equal(r.status, 200)
    for (const key of ['risk_level', 'risk_score', 'analysis', 'topics', 'assigned_to', 'investigations']) {
      assert.equal(key in r.data, false, `employee must not see ${key}`)
    }
    assert.deepEqual(r.data.messages.map((m) => m.body), ['Could you share the dates this happened?'])
    assert.equal((await employee.req('GET', `/api/complaints/${caseId}`)).status, 403)
  })

  await t.test('investigators only see assigned cases, without risk', async () => {
    assert.equal((await investigator.req('GET', `/api/complaints/${caseId}`)).status, 404)
    assert.equal((await hr.req('PATCH', `/api/complaints/${caseId}/assign`, { investigator_id: ids.investigator })).status, 200)
    const r = await investigator.req('GET', `/api/complaints/${caseId}`)
    assert.equal(r.status, 200)
    assert.equal(r.data.status, 'assigned')
    assert.equal(r.data.risk_level, null)
    assert.ok(r.data.analysis.investigation_steps.length > 0)
    assert.equal((await investigator.req('PATCH', `/api/complaints/${caseId}/status`, { status: 'closed' })).status, 403)
    assert.equal((await investigator.req('POST', `/api/complaints/${caseId}/investigations`, { kind: 'finding', body: 'Two witnesses confirm' })).status, 200)
    assert.equal((await hr.req('GET', `/api/complaints/${caseId}`)).data.status, 'investigation')
  })

  await t.test('evidence uploads are type checked', async () => {
    const good = new FormData()
    good.append('file', new Blob([PNG], { type: 'image/png' }), 'photo.png')
    assert.equal((await employee.req('POST', `/api/my/${caseId}/attachments`, good)).status, 200)
    const bad = new FormData()
    bad.append('file', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'fake.png')
    assert.equal((await employee.req('POST', `/api/my/${caseId}/attachments`, bad)).status, 415)
    const files = (await employee.req('GET', `/api/my/${caseId}`)).data.attachments
    const dl = await employee.req('GET', `/api/my/${caseId}/attachments/${files[0].id}`, undefined, { raw: true })
    assert.equal(dl.status, 200)
    assert.equal(dl.headers.get('content-type'), 'image/png')
  })

  await t.test('each team does its part and sends the case on', async () => {
    const inbox = async (c) => (await c.req('GET', '/api/complaints?view=inbox')).data.complaints.map((x) => x.id)
    const view = async () => (await hr.req('GET', `/api/complaints/${caseId}`)).data
    const send = (c, to, note) => c.req('POST', `/api/complaints/${caseId}/handoff`, { to, note })
    // Assigned earlier, so it is with Investigation
    assert.equal((await view()).holder, 'investigator')
    assert.ok((await inbox(investigator)).includes(caseId))
    assert.ok(!(await inbox(hr)).includes(caseId))
    assert.equal((await send(hr, 'compliance', 'Not my turn')).status, 403, 'only the team holding the case acts')

    assert.equal((await send(investigator, 'hr', 'Two witnesses confirm the comments')).status, 200)
    let v = await view()
    assert.equal(v.holder, 'hr')
    assert.equal(v.can_act, true)
    assert.equal(v.actions[0].note, 'Two witnesses confirm the comments')
    assert.ok((await inbox(hr)).includes(caseId))
    assert.equal((await investigator.req('GET', `/api/complaints/${caseId}`)).status, 200, 'investigator keeps access to cases they worked on')

    assert.equal(v.can_close, false, 'HR cannot close a critical case')
    assert.equal((await send(hr, 'close', 'Supervisor warned')).status, 409)
    assert.equal((await send(hr, 'compliance', 'Supervisor moved to another store and warned in writing')).status, 200)
    assert.ok((await inbox(compliance)).includes(caseId))
    assert.equal((await chro.req('GET', `/api/complaints/${caseId}`)).status, 404, 'the CHRO sees a case only once it is sent for closing')
    assert.equal((await send(compliance, 'close', 'Please close: moved and warned')).status, 200)
    v = await view()
    assert.equal(v.status, 'under_review', 'asking to close does not close')
    assert.equal(v.holder, 'chro')
    assert.equal((await send(compliance, 'close', 'Closing myself')).status, 403)
    assert.equal((await send(admin, 'close', 'Closing as admin')).status, 403, 'not even the admin can close')
    for (const status of ['resolved', 'closed', 'under_review']) assert.equal((await admin.req('PATCH', `/api/complaints/${caseId}/status`, { status })).status, 409)
    assert.equal((await ceo.req('GET', `/api/complaints/${caseId}`)).status, 404, 'other leaders do not see it')
    assert.ok((await inbox(chro)).includes(caseId))
    assert.ok((await chro.req('GET', '/api/notifications')).data.notifications.some((n) => n.title === `${caseId} needs your approval to close`))
    assert.equal((await chro.req('GET', `/api/complaints/${caseId}`)).data.final_close, true)
    assert.equal((await send(chro, 'compliance', 'Add the date of the warning')).status, 200, 'the CHRO can send it back')
    assert.equal((await view()).holder, 'compliance')
    assert.equal((await send(chro, 'close', 'Not with me now')).status, 409)
    assert.equal((await send(compliance, 'close', 'Date added')).status, 200)
    assert.equal((await send(chro, 'close', 'Supervisor moved to another store and warned in writing')).status, 200)

    v = await view()
    assert.equal(v.status, 'resolved')
    assert.equal(v.holder, null)
    const ev = (await employee.req('GET', `/api/my/${caseId}`)).data
    assert.ok(ev.dispute_until, 'employee sees the dispute deadline')
    assert.ok(ev.events.some((e) => e.note === 'Supervisor moved to another store and warned in writing'), 'employee sees the closing note')
    assert.ok(!ev.events.some((e) => /witnesses/.test(e.note ?? '')), 'team notes stay with staff')

    assert.equal((await employee.req('POST', `/api/my/${caseId}/reopen`, { reason: 'He still works my shifts' })).status, 200)
    v = await view()
    assert.equal(v.status, 'reopened')
    assert.equal(v.holder, 'hr', 'a reopened case goes back to HR')

    assert.equal((await employee.req('POST', `/api/my/${caseId}/confirm`)).status, 409, 'only resolved complaints can be confirmed')
    assert.equal((await send(hr, 'compliance', 'Employee says it continues; supervisor dismissed')).status, 200)
    assert.equal((await send(compliance, 'close', 'Supervisor dismissed')).status, 200)
    assert.equal((await employee.req('POST', `/api/my/${caseId}/confirm`)).status, 409, 'not closed until the CHRO agrees')
    assert.equal((await send(chro, 'close', 'Supervisor dismissed')).status, 200)
    assert.equal((await employee.req('POST', `/api/my/${caseId}/confirm`)).status, 200)
    assert.equal((await view()).status, 'closed', 'the employee confirming closes the case')
    assert.equal((await employee.req('POST', `/api/my/${caseId}/reopen`, { reason: 'Still happening' })).status, 409, 'closed cases cannot be reopened')
  })

  await t.test('the mobile number reaches the case team, and the inbox count is per team', async () => {
    const bad = await new Client().req('POST', '/api/complaints/anonymous', { ...who, phone: 'call me', title: 'Phone check', category: 'wages', description: 'Salary has been late for two months in a row now.' })
    assert.equal(bad.status, 400)
    const r = await new Client().req('POST', '/api/complaints/anonymous', { ...who, phone: '+966 55 123 4567', title: 'Phone check', category: 'wages', description: 'Salary has been late for two months in a row now.' })
    assert.equal(r.status, 201)
    assert.equal((await hr.req('GET', `/api/complaints/${r.data.id}`)).data.reporter.phone, '+966 55 123 4567')
    const before = (await investigator.req('GET', '/api/complaints/inbox-count')).data.count
    assert.equal((await hr.req('POST', `/api/complaints/${r.data.id}/handoff`, { to: 'investigator', note: 'Please check payroll' })).status, 200)
    assert.equal((await investigator.req('GET', '/api/complaints/inbox-count')).data.count, before + 1)
  })

  await t.test('a complaint sent straight to a leader is hidden from everyone else until the leader involves a team', async () => {
    assert.equal((await admin.req('POST', '/api/admin/users', { email: `coo-${run}@example.com`, name: 'Test COO', role: 'executive', password: pw })).status, 400, 'a leader needs a job title')
    const made = await admin.req('POST', '/api/admin/users', { email: `coo-${run}@example.com`, name: 'Test COO', role: 'executive', title: 'COO', password: pw })
    assert.equal(made.status, 201)
    const coo = await login(`coo-${run}@example.com`, pw)
    const meta = (await new Client().req('GET', '/api/meta')).data
    assert.ok(meta.leaders.some((l) => l.id === made.data.id && l.title === 'COO'))

    const bad = await new Client().req('POST', '/api/complaints/anonymous', { ...direct, title: 'Bad leader', category: 'wages', description: 'My area manager threatens us when we ask about overtime pay.', leaders: [made.data.id, 999999] })
    assert.equal(bad.status, 400, 'every chosen leader must be a real leader')

    const r = await new Client().req('POST', '/api/complaints/anonymous', {
      ...direct, title: 'Straight to the COO', category: 'wages', description: 'My area manager threatens us when we ask about overtime pay.', leaders: [made.data.id, chroUser.id],
    })
    assert.equal(r.status, 201)
    assert.equal((await chro.req('GET', `/api/complaints/${r.data.id}`)).status, 200, 'every leader ticked can open it')
    assert.equal((await ceo.req('GET', `/api/complaints/${r.data.id}`)).status, 404, 'a leader who was not ticked cannot')
    assert.equal((await chro.req('GET', '/api/complaints/inbox-count')).data.count, 1)
    for (const [who_, cl] of [['HR', hr], ['admin', admin], ['compliance', compliance]]) {
      assert.equal((await cl.req('GET', `/api/complaints/${r.data.id}`)).status, 404, `${who_} cannot open it`)
      assert.ok(!(await cl.req('GET', '/api/complaints?view=all')).data.complaints.some((x) => x.id === r.data.id), `${who_} does not see it in the list`)
    }
    const inbox = (await coo.req('GET', '/api/complaints?view=inbox')).data.complaints
    assert.deepEqual(inbox.map((x) => x.id), [r.data.id], 'the leader sees only what was sent to them')
    const cv = (await coo.req('GET', `/api/complaints/${r.data.id}`)).data
    assert.equal(cv.can_act, true)
    assert.equal(cv.leader_only, true)

    const tracker = new Client()
    await tracker.req('POST', '/api/track/login', { id: r.data.id, employee_no: direct.employee_no, store_id: who.store_id })
    assert.deepEqual((await tracker.req('GET', '/api/track')).data.sent_to.map((l) => l.title).sort(), ['CHRO', 'COO'], 'the employee sees who it went to')

    assert.equal((await coo.req('POST', `/api/complaints/${r.data.id}/handoff`, { to: 'hr', note: 'Please look into overtime at this store' })).status, 200)
    assert.equal((await hr.req('GET', `/api/complaints/${r.data.id}`)).status, 200, 'HR sees it once the leader sends it')
    assert.equal((await coo.req('GET', `/api/complaints/${r.data.id}`)).data.can_act, false)
    assert.equal((await chro.req('GET', `/api/complaints/${r.data.id}`)).data.can_act, false, 'once one leader sends it on, it has left leadership')
    assert.ok((await chro.req('GET', '/api/notifications')).data.notifications.some((n) => n.title.startsWith(r.data.id)), 'the other leaders are told')

    const old = await new Client().req('POST', '/api/complaints/anonymous', {
      ...direct, title: 'Old form, one leader', category: 'wages', description: 'My area manager threatens us when we ask about overtime pay.', direct_to: ceoUser.id,
    })
    assert.equal((await ceo.req('GET', `/api/complaints/${old.data.id}`)).status, 200, 'a single leader still works')
  })

  await t.test('a message to leadership needs all details, and the CEO gets one a year per employee', async () => {
    const file = (over) => new Client().req('POST', '/api/complaints/anonymous', {
      ...direct, title: 'For leadership', category: 'wages', description: 'My area manager threatens us when we ask about overtime pay.', leaders: [chroUser.id], ...over,
    })
    for (const k of ['reporter_name', 'employee_no', 'phone', 'store_id']) assert.equal((await file({ [k]: '' })).status, 400, `${k} is needed`)
    // The test above already sent one to the CEO with these details
    const other = { reporter_name: `Someone Else ${run}`, employee_no: `X-${run}` }
    assert.equal((await file({ leaders: [ceoUser.id] })).status, 409)
    assert.equal((await file({ leaders: [ceoUser.id, chroUser.id], reporter_name: other.reporter_name, employee_no: `d${run}` })).status, 409, 'same employee ID, written differently')
    assert.equal((await file({ leaders: [ceoUser.id], employee_no: `N-${run}` })).status, 201, 'same name, another employee ID')
    assert.equal((await file({})).status, 201, 'other leaders have no limit')
    const ok = await file({ leaders: [ceoUser.id], ...other })
    assert.equal(ok.status, 201, 'another employee can write to the CEO')
    d1(`UPDATE complaints SET created_at = datetime('now', '-366 days') WHERE id = '${ok.data.id}'`)
    assert.equal((await file({ leaders: [ceoUser.id], ...other })).status, 201, 'a year later they can again')
  })

  await t.test('theft and sexual harassment go only to leadership, and stay private until closed by the CHRO', async () => {
    for (const category of ['theft', 'sexual-harassment']) {
      const base = { ...direct, title: 'Direct topic', category, description: 'This is a test report that must reach leadership only.' }
      assert.equal((await new Client().req('POST', '/api/complaints/anonymous', base)).status, 400, 'never a normal complaint')
      assert.equal((await employee.req('POST', '/api/my', base)).status, 400)
      const r = await new Client().req('POST', '/api/complaints/anonymous', { ...base, leaders: [chroUser.id] })
      assert.equal(r.status, 201)
      assert.equal((await hr.req('GET', `/api/complaints/${r.data.id}`)).status, 404)
    }
    // Sent to the CEO only: the CEO asks to close, the CHRO decides, no team sees it
    const r = await new Client().req('POST', '/api/complaints/anonymous', { ...direct, reporter_name: `Third ${run}`, employee_no: `T-${run}`, title: 'To the CEO', category: 'theft',
      description: 'This is a test report that must reach leadership only.', leaders: [ceoUser.id] })
    const send = (c, to) => c.req('POST', `/api/complaints/${r.data.id}/handoff`, { to, note: 'Looked into it' })
    assert.equal((await chro.req('GET', `/api/complaints/${r.data.id}`)).status, 404)
    assert.equal((await send(ceo, 'close')).status, 200)
    assert.equal((await ceo.req('GET', `/api/complaints/${r.data.id}`)).data.can_act, false)
    assert.equal((await send(chro, 'leadership')).status, 200, 'given back to the CEO')
    assert.equal((await ceo.req('GET', `/api/complaints/${r.data.id}`)).data.can_act, true)
    assert.equal((await send(ceo, 'close')).status, 200)
    assert.equal((await send(chro, 'close')).status, 200)
    assert.equal((await ceo.req('GET', `/api/complaints/${r.data.id}`)).data.status, 'resolved')
    assert.equal((await hr.req('GET', `/api/complaints/${r.data.id}`)).status, 404, 'HR never sees it')
  })

  await t.test('the admin sets who is emailed', async () => {
    assert.equal((await hr.req('PUT', '/api/admin/alerts/hr', { emails: 'a@example.com' })).status, 403)
    assert.equal((await admin.req('PUT', '/api/admin/alerts/hr', { emails: 'not an email' })).status, 400)
    assert.equal((await admin.req('PUT', '/api/admin/alerts/user:999999', { emails: 'a@example.com' })).status, 404)
    assert.equal((await admin.req('PUT', '/api/admin/alerts/hr', { emails: 'A@example.com; b@example.com, a@example.com' })).data.emails, 'a@example.com,b@example.com')
    assert.equal((await admin.req('PUT', `/api/admin/alerts/user:${chroUser.id}`, { emails: 'chro@example.com' })).status, 200)
    const alerts = (await admin.req('GET', '/api/admin/settings')).data.alerts
    assert.equal(alerts.find((a) => a.target === 'hr').emails, 'a@example.com,b@example.com')
    assert.equal(alerts.find((a) => a.target === `user:${chroUser.id}`).emails, 'chro@example.com')
    assert.equal((await admin.req('PUT', '/api/admin/alerts/hr', { emails: '' })).data.emails, '')
  })

  await t.test('employees can share what they like, and HR reads it', async () => {
    assert.equal((await new Client().req('POST', '/api/feedback', { topic: 'manager', message: `My supervisor trains everyone ${run}` })).status, 201)
    const list = await hr.req('GET', '/api/feedback')
    assert.ok(list.data.feedback.some((f) => f.message.endsWith(run) && f.topic === 'manager' && f.name === null))
    assert.equal((await employee.req('GET', '/api/feedback')).status, 403)
  })

  await t.test('people involved are saved, the reporter is left out, and the admin sees repeat names', async () => {
    const boss = `Manager ${run}`
    const file = (title, people) => new Client().req('POST', '/api/complaints/anonymous', {
      ...who, title, category: 'wages', description: 'The supervisor keeps changing my shifts without notice every week.', people,
    })
    const a = await file('People check one', [{ name: boss, role: 'Store manager', relation: 'involved' }, { name: 'sara  TEST', relation: 'involved' }, { name: 'Omar Witness', relation: 'witness' }])
    assert.equal(a.status, 201)
    const hv = (await hr.req('GET', `/api/complaints/${a.data.id}`)).data
    assert.deepEqual(hv.people.map((p) => [p.name, p.relation]), [[boss, 'involved'], ['Omar Witness', 'witness']], 'the reporter is not saved as a person involved')
    assert.equal((await new Client().req('POST', '/api/complaints/anonymous', { ...who, title: 'x', category: 'wages', description: 'The supervisor keeps changing my shifts.', people: 'nope' })).status, 400)
    const b = await file('People check two', [{ name: `mr ${boss.toUpperCase()}`, relation: 'involved' }])
    assert.equal(b.status, 201)
    const av = (await admin.req('GET', `/api/complaints/${b.data.id}`)).data
    assert.deepEqual(av.people[0].other_cases, [a.data.id], 'the admin sees the other complaint naming the same person')
    assert.deepEqual((await hr.req('GET', `/api/complaints/${b.data.id}`)).data.people[0].other_cases, [], 'only the admin sees repeats')
    const dash = (await admin.req('GET', '/api/dashboard')).data
    const row = dash.repeat_people.find((p) => p.name_key === `manager${run}`)
    assert.equal(row.n, 2)
    assert.deepEqual((await hr.req('GET', '/api/dashboard')).data.repeat_people, [])
  })

  await t.test('complaints without an account track by complaint number and branch, and the case team sees who filed', async () => {
    const anon = new Client()
    const r = await anon.req('POST', '/api/complaints/anonymous', {
      ...who, store_id: meta.data.stores.find((x) => x.code === 'B47').id, title: 'Salary paid late again', category: 'wages', department_id: 2,
      description: 'Our salary has been delayed by three weeks for the last two months and nobody explains why.',
    })
    assert.equal(r.status, 201)
    assert.equal('pin' in r.data, false, 'no PIN is issued')
    const row = JSON.parse(d1(`SELECT reporter_id, anonymous FROM complaints WHERE id = '${r.data.id}'`))[0].results[0]
    assert.deepEqual(row, { reporter_id: null, anonymous: 1 })
    const auditRow = JSON.parse(d1(`SELECT actor_id FROM audit_logs WHERE entity_id = '${r.data.id}' AND action = 'complaint_created'`))[0].results[0]
    assert.equal(auditRow.actor_id, null)

    const tracker = new Client()
    const b47 = meta.data.stores.find((x) => x.code === 'B47').id
    assert.equal((await tracker.req('POST', '/api/track/login', { id: r.data.id.toLowerCase(), employee_no: 'e1042', store_id: b47 })).status, 200, 'complaint number and employee ID in any case, with the branch')
    const view = await tracker.req('GET', '/api/track')
    assert.equal(view.data.title, 'Salary paid late again')
    assert.equal('risk_level' in view.data, false)
    assert.equal((await tracker.req('POST', '/api/track/messages', { body: 'Payslips attached next' })).status, 200)
    const hv = (await hr.req('GET', `/api/complaints/${r.data.id}`)).data
    assert.deepEqual(hv.reporter, { name: 'Sara Test', employee_no: 'E-1042', phone: null, email: null })
    assert.equal(hv.messages[0].sender_name, 'Sara Test')
    assert.equal(hv.store_code, 'B47')
    assert.equal(hv.area_manager, 'Mohamed Daraghmaeh')
    assert.equal(hv.regional_manager, 'Mohamed Mehrez')
    assert.equal('reporter_name' in view.data || 'employee_no' in view.data, false, 'the tracking view does not echo identity')

    assert.equal((await new Client().req('POST', '/api/track/login', { id: caseId, employee_no: 'E-1042', store_id: store.id })).status, 401, 'signed-in complaints do not open on the Track page')
    assert.equal((await new Client().req('POST', '/api/track/login', { id: r.data.id, employee_no: 'E-1042' })).status, 400, 'the branch is needed')
    assert.equal((await new Client().req('POST', '/api/track/login', { id: r.data.id, store_id: b47 })).status, 400, 'the employee ID is needed')
    assert.equal((await new Client().req('POST', '/api/track/login', { id: r.data.id, employee_no: 'E-9', store_id: b47 })).status, 401, 'a different employee ID does not open it')
    d1(`UPDATE complaints SET reporter_employee_no = NULL WHERE id = '${r.data.id}'`)
    assert.equal((await new Client().req('POST', '/api/track/login', { id: r.data.id, employee_no: 'E-9', store_id: b47 })).status, 200, 'older complaints without an employee ID still open')
    d1(`UPDATE complaints SET reporter_employee_no = 'E-1042' WHERE id = '${r.data.id}'`)
    const other = meta.data.stores.find((x) => x.id !== b47).id
    const guesser = new Client()
    for (let i = 0; i < 4; i++) assert.equal((await guesser.req('POST', '/api/track/login', { id: r.data.id, employee_no: 'E-1042', store_id: other })).status, 401)
    assert.equal((await guesser.req('POST', '/api/track/login', { id: r.data.id, employee_no: 'E-1042', store_id: b47 })).status, 429, 'locked after 5 wrong tries')
  })

  await t.test('the branch and employee ID are required; name and mobile are optional', async () => {
    const base = { title: 'Missing details test', category: 'general', description: 'A suggestion to improve the staff room for everyone.' }
    assert.equal((await employee.req('POST', '/api/my', { ...base, reporter_name: 'Sara Test', employee_no: 'E-1042' })).status, 400, 'no branch')
    assert.equal((await employee.req('POST', '/api/my', { ...base, ...who, employee_no: 'E 10; drop' })).status, 400, 'a given employee ID is still checked')
    const bare = await new Client().req('POST', '/api/complaints/anonymous', { ...base, store_id: store.id, reporter_name: '', employee_no: 'E-77' })
    assert.equal(bare.status, 201, 'branch and employee ID are enough')
    assert.equal((await new Client().req('POST', '/api/complaints/anonymous', { ...base, store_id: store.id, employee_no: '  ' })).status, 400, 'no employee ID')
    const hv = (await hr.req('GET', `/api/complaints/${bare.data.id}`)).data
    assert.deepEqual(hv.reporter, { name: null, employee_no: 'E-77', phone: null, email: null })
    const tracker = new Client()
    assert.equal((await tracker.req('POST', '/api/track/login', { id: bare.data.id, employee_no: 'E-77', store_id: store.id })).status, 200, 'and it can still be tracked')
  })

  await t.test('stores: admin adds them, staff filter by area and regional manager', async () => {
    const code = `T${run}`.slice(0, 12).toUpperCase()
    const AM = `Test Area Manager ${run}`, ROM = `Test ROM ${run}`
    const add = { code, name: 'Test Mall', city: 'Riyadh', region: 'Central', area_manager: AM, regional_manager: ROM }
    assert.equal((await hr.req('POST', '/api/admin/stores', add)).status, 403)
    const created = await admin.req('POST', '/api/admin/stores', add)
    assert.equal(created.status, 201)
    assert.equal((await admin.req('POST', '/api/admin/stores', add)).status, 409)
    const pub = await new Client().req('GET', '/api/meta')
    assert.ok(pub.data.stores.some((x) => x.code === code))
    assert.equal('area_manager' in pub.data.stores[0], false, 'the public list does not expose managers')
    const filed = await employee.req('POST', '/api/my', { ...who, store_id: created.data.id, title: 'Store test', category: 'work-schedule',
      description: 'Our shift roster changes every week without notice and breaks are skipped.' })
    assert.equal(filed.status, 201)
    const byAm = await hr.req('GET', `/api/complaints?am=${encodeURIComponent(AM)}`)
    assert.deepEqual(byAm.data.complaints.map((x) => x.id), [filed.data.id])
    const byRom = await hr.req('GET', `/api/complaints?rom=${encodeURIComponent(ROM)}`)
    assert.equal(byRom.data.complaints.length, 1)
    await wait(800)
    const dash = await compliance.req('GET', '/api/dashboard')
    const row = dash.data.managers.find((m) => m.am === AM)
    assert.equal(row.rom, ROM)
    assert.equal(row.stores, 1)
    assert.equal(row.total, 1)
    assert.ok(dash.data.heatmap.cells.am.some((c) => c.col === AM))
    // Closed stores leave the employee list
    assert.equal((await admin.req('PATCH', `/api/admin/stores/${created.data.id}`, { active: false })).status, 200)
    assert.equal((await new Client().req('GET', '/api/meta')).data.stores.some((x) => x.code === code), false)
  })

  await t.test('high risk cases escalate to compliance after 3 days', async () => {
    const r = await employee.req('POST', '/api/my', {
      ...who, title: 'Overtime not paid', category: 'overtime', department_id: 3,
      description: 'I worked 60 hours a week in October and the overtime hours were never paid in my salary.',
    })
    await wait(1500)
    d1(`UPDATE complaints SET created_at = datetime('now', '-4 days') WHERE id = '${r.data.id}'`)
    await fetch(`${BASE}/cdn-cgi/local/explorer/api/local/scheduled?worker=wecare`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cron: '15 * * * *' }),
    })
    await wait(1000)
    const v = (await compliance.req('GET', `/api/complaints/${r.data.id}`)).data
    assert.equal(v.risk_level, 'high')
    assert.equal(v.escalated_to, 'compliance')
  })

  await t.test('keyword rules match whole words only', async () => {
    const leave = await hr.req('POST', '/api/compliance/assistant', { text: 'My manager refuses annual leave and sends a message every day' })
    assert.equal(leave.data.category, 'annual-leave', '"age" must not match inside "manager" or "message"')
    assert.equal(leave.data.risk_level, 'medium')
    const fired = await hr.req('POST', '/api/compliance/assistant', { text: 'I was fired without any notice period after six years' })
    assert.equal(fired.data.category, 'termination', '"fired" is termination, not a fire safety incident')
  })

  await t.test('Arabic complaints are classified, and Arabic names are served', async () => {
    const wages = await hr.req('POST', '/api/compliance/assistant', { text: 'لم يصل راتبي منذ شهرين والشركة تؤخر المستحقات' })
    assert.equal(wages.data.category, 'wages', 'راتبي and المستحقات are wage keywords')
    assert.equal(wages.data.category_name_ar, 'الأجور والرواتب')
    const harassment = await hr.req('POST', '/api/compliance/assistant', { text: 'مديري يتحرش بي ويهددني بالفصل إذا اشتكيت' })
    assert.equal(harassment.data.category, 'harassment', 'harassment outranks management and termination')
    assert.equal(harassment.data.risk_level, 'critical')
    const meta = await new Client().req('GET', '/api/meta')
    assert.ok(meta.data.categories.every((c) => c.name_ar), 'every category has an Arabic name')
    assert.ok(meta.data.departments.some((d) => d.name_ar === 'الموارد البشرية'))
  })

  await t.test('dashboard returns KPIs and a compliance score', async () => {
    const r = await compliance.req('GET', '/api/dashboard')
    assert.equal(r.status, 200)
    assert.ok(r.data.kpis.open >= 2)
    assert.ok(r.data.compliance.score <= 100)
    assert.equal((await employee.req('GET', '/api/dashboard')).status, 403)
  })

  await t.test('audit log is append-only', async () => {
    const refused = (sql) => { try { d1(sql); return '' } catch (e) { return String(e.stdout) } }
    assert.match(refused("UPDATE audit_logs SET action = 'x'"), /append-only/)
    assert.match(refused('DELETE FROM audit_logs'), /append-only/)
    const r = await admin.req('GET', `/api/admin/audit?entity_id=${caseId}`)
    const actions = r.data.entries.map((e) => e.action)
    for (const a of ['complaint_created', 'complaint_viewed', 'assignment_updated', 'evidence_uploaded', 'finding_added']) {
      assert.ok(actions.includes(a), `audit has ${a}`)
    }
  })
})
