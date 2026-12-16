import { Hono } from 'hono'
import { adminRoutes } from './admin'
import { authRoutes, sessionMiddleware } from './auth'
import { autoCloseResolved, caseRoutes, employeeRoutes, publicRoutes, retryAiAnalysis, staffDirectory } from './complaints'
import { feedbackRoutes } from './feedback'
import { insightRoutes, runEscalations } from './insights'
import { type AppEnv, type Env, HttpError } from './lib'

const app = new Hono<AppEnv>().basePath('/api')

app.use('*', async (c, next) => {
  // Mutations must carry the X-WeCare header. Browsers cannot send it cross-site without
  // a CORS preflight, which this API never approves, so it blocks cross-site request forgery.
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD' && c.req.header('x-wecare') !== '1') {
    return c.json({ error: 'Missing request header' }, 403)
  }
  await next()
  c.header('Cache-Control', 'no-store')
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'same-origin')
  c.header('Strict-Transport-Security', 'max-age=63072000; includeSubDomains')
})
app.use('*', sessionMiddleware)

app.route('/auth', authRoutes)
app.route('/', publicRoutes)
app.route('/my', employeeRoutes)
app.route('/complaints', caseRoutes)
app.route('/staff', staffDirectory)
app.route('/', insightRoutes)
app.route('/admin', adminRoutes)
app.route('/feedback', feedbackRoutes)

app.notFound((c) => c.json({ error: 'Not found' }, 404))
app.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status)
  if (err instanceof SyntaxError) return c.json({ error: 'Invalid request body' }, 400)
  console.error(err)
  return c.json({ error: 'Something went wrong' }, 500)
})

/**
 * Static file serving ignores Range requests, and Safari will not play a video without them.
 * Media files go through here so a byte range gets a 206 with just those bytes.
 */
async function serveMedia(req: Request, env: Env): Promise<Response> {
  const res = await env.ASSETS.fetch(new Request(req.url, { method: 'GET' }))
  if (!res.ok) return res
  const headers = new Headers(res.headers)
  headers.set('Accept-Ranges', 'bytes')
  headers.set('Cache-Control', 'public, max-age=604800')
  headers.set('X-Content-Type-Options', 'nosniff')
  const body = await res.arrayBuffer()
  const size = body.byteLength
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '')
  if (!m || (!m[1] && !m[2])) {
    headers.set('Content-Length', String(size))
    return new Response(req.method === 'HEAD' ? null : body, { status: 200, headers })
  }
  // "bytes=100-" is from 100 to the end, "bytes=-500" is the last 500 bytes
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]))
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
  if (start >= size || start > end) {
    headers.set('Content-Range', `bytes */${size}`)
    return new Response(null, { status: 416, headers })
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
  headers.set('Content-Length', String(end - start + 1))
  return new Response(req.method === 'HEAD' ? null : body.slice(start, end + 1), { status: 206, headers })
}

export default {
  fetch(req: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(req.url)
    // The workers.dev address sends people to the custom domain. The domain's proxy fetches this
    // address too, and is let through by its shared key.
    const viaProxy = Boolean(env.PROXY_KEY) && req.headers.get('x-wecare-proxy-key') === env.PROXY_KEY
    if (url.hostname.endsWith('.workers.dev') && !viaProxy && env.APP_URL && (req.method === 'GET' || req.method === 'HEAD')) {
      return Response.redirect(env.APP_URL + url.pathname + url.search, 301)
    }
    // The old wecare.hmreport.com address still reaches us through the proxy: send it to the new one.
    const forwardedHost = viaProxy ? req.headers.get('x-forwarded-host') : null
    if (forwardedHost && env.APP_URL && forwardedHost !== new URL(env.APP_URL).host && (req.method === 'GET' || req.method === 'HEAD')) {
      return Response.redirect(env.APP_URL + url.pathname + url.search, 301)
    }
    if (url.pathname.startsWith('/media/')) return serveMedia(req, env)
    if (url.pathname.startsWith('/api/') || url.pathname === '/api') return app.fetch(req, env, ctx)
    return env.ASSETS.fetch(req)
  },
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runEscalations(env).then((n) => console.log(`escalations: ${n}`)))
    ctx.waitUntil(autoCloseResolved(env).then((n) => console.log(`Auto-closed: ${n}`)))
    ctx.waitUntil(retryAiAnalysis(env).then((n) => console.log(`AI re-analysis: ${n}`)))
  },
} satisfies ExportedHandler<Env>
