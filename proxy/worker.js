// VoiceUp custom-domain proxy (serves voiceup.hmreport.com, and wecare.hmreport.com while it redirects). Deploy this in the Cloudflare account that owns the domain,
// attach the subdomain to it, and set two settings on it:
//   ORIGIN     (text)   https://wecare.magictales64.workers.dev
//   PROXY_KEY  (secret) the same value as the PROXY_KEY secret on the wecare Worker (the VoiceUp app)
// To send VoiceUp's email alerts, onboard the domain in Email Service and add one binding:
//   EMAIL      (Send email binding)
// Every other request is passed to VoiceUp unchanged, with the visitor's IP so rate limits stay per person.
const EMAIL_PATH = '/__voiceup/email'

/** Only VoiceUp knows the key. GET says whether the EMAIL binding is there, POST sends one email. */
async function email(request, env) {
  if (!env.PROXY_KEY || request.headers.get('x-wecare-proxy-key') !== env.PROXY_KEY) return new Response('Not found', { status: 404 })
  if (request.method === 'GET') return Response.json({ ready: Boolean(env.EMAIL) })
  if (request.method !== 'POST') return new Response('Not found', { status: 404 })
  if (!env.EMAIL) return Response.json({ sent: false, code: 'NO_BINDING' }, { status: 503 })
  try {
    const { from, to, subject, text, html } = await request.json()
    await env.EMAIL.send({ from: { email: from, name: 'VoiceUp' }, to, subject, text, ...(html && { html }) })
    return Response.json({ sent: true })
  } catch (e) {
    return Response.json({ sent: false, code: e.code ?? 'FAILED', message: String(e.message ?? e) }, { status: 502 })
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === EMAIL_PATH) return email(request, env)
    const origin = new URL(env.ORIGIN)
    const target = new URL(url.pathname + url.search, origin)

    const upstream = new Request(target, request)
    upstream.headers.set('x-wecare-client-ip', request.headers.get('cf-connecting-ip') ?? '')
    upstream.headers.set('x-wecare-proxy-key', env.PROXY_KEY)
    upstream.headers.set('x-forwarded-host', url.host)

    const response = await fetch(upstream, { redirect: 'manual' })

    // Keep visitors on the subdomain if VoiceUp ever answers with a redirect to its own address
    const location = response.headers.get('location')
    if (location && location.startsWith(origin.origin)) {
      const headers = new Headers(response.headers)
      headers.set('location', url.origin + location.slice(origin.origin.length))
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
    }
    return response
  },
}
