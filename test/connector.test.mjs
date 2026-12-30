// The domain connector (proxy/worker.js): only VoiceUp can send email through it, everything else is passed on
import { test } from 'node:test'
import assert from 'node:assert/strict'
import connector from '../proxy/worker.js'

const call = (env, init = {}, path = '/__voiceup/email') => connector.fetch(new Request(`https://voiceup.example${path}`, init), { ORIGIN: 'https://app.example', PROXY_KEY: 'k', ...env })
const key = { 'x-wecare-proxy-key': 'k' }
const mail = { from: 'voiceup@example.com', to: 'hr@example.com', subject: 'S', text: 'T', html: '<p>T</p>' }
const post = { method: 'POST', headers: key, body: JSON.stringify(mail) }

test('the email address refuses anyone without the key', async () => {
  const EMAIL = { send: () => assert.fail('must not send') }
  assert.equal((await call({ EMAIL }, { method: 'POST', body: JSON.stringify(mail) })).status, 404)
  assert.equal((await call({ EMAIL }, { ...post, headers: { 'x-wecare-proxy-key': 'wrong' } })).status, 404)
  assert.equal((await call({ EMAIL, PROXY_KEY: undefined }, { ...post, headers: { 'x-wecare-proxy-key': 'undefined' } })).status, 404)
})

test('it says whether it can send, sends, and reports why not', async () => {
  assert.deepEqual(await (await call({}, { headers: key })).json(), { ready: false })
  assert.equal((await (await call({}, post)).json()).code, 'NO_BINDING')
  const sent = []
  const EMAIL = { send: async (m) => { sent.push(m) } }
  assert.deepEqual(await (await call({ EMAIL }, { headers: key })).json(), { ready: true })
  assert.deepEqual(await (await call({ EMAIL }, post)).json(), { sent: true })
  assert.deepEqual(sent, [{ ...mail, from: { email: mail.from, name: 'VoiceUp' } }])
  const refuse = { send: async () => { throw Object.assign(new Error('no'), { code: 'E_RECIPIENT_NOT_ALLOWED' }) } }
  assert.equal((await (await call({ EMAIL: refuse }, post)).json()).code, 'E_RECIPIENT_NOT_ALLOWED')
})

test('other requests still go to VoiceUp with the key', async (t) => {
  let got
  t.mock.method(globalThis, 'fetch', async (req) => { got = req; return new Response('page') })
  assert.equal(await (await call({}, {}, '/track?a=1')).text(), 'page')
  assert.equal(got.url, 'https://app.example/track?a=1')
  assert.equal(got.headers.get('x-wecare-proxy-key'), 'k')
})
