// VoiceUp custom-domain proxy (serves voiceup.hmreport.com, and wecare.hmreport.com while it redirects). Deploy this in the Cloudflare account that owns the domain,
// attach the subdomain to it, and set two settings on it:
//   ORIGIN     (text)   https://wecare.magictales64.workers.dev
//   PROXY_KEY  (secret) the same value as the PROXY_KEY secret on the wecare Worker (the VoiceUp app)
// Every request is passed to VoiceUp unchanged, with the visitor's IP so rate limits stay per person.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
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
