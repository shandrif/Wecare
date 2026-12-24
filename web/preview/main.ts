// Design preview: the real pages on sample data. It never calls the live service, and nothing typed here is sent.
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/ibm-plex-sans/latin-700.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './preview.css'
import { createApp } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { i18nReady } from '../src/i18n'
import Preview from './Preview.vue'
import Landing from './Landing.vue'

const meta = {
  categories: [{ slug: 'wages', name: 'Wages', name_ar: 'الأجور' }, { slug: 'treatment', name: 'Unfair treatment', name_ar: 'معاملة غير عادلة' }],
  departments: [], stores: [{ id: 1, code: 'S01', name: 'Sample branch', name_ar: 'فرع تجريبي', city: 'Riyadh' }],
  leaders: [{ id: 1, name: 'CEO', title: 'CEO' }, { id: 2, name: 'COO', title: 'COO' }],
}
const real = window.fetch.bind(window)
window.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input)
  if (!url.includes('/api/')) return real(input, init)
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  if (url.endsWith('/meta')) return json(meta)
  if (url.endsWith('/complaints/anonymous')) return json({ id: 'WC-SAMPLE01' })
  return json({ error: 'This is a design preview. Nothing is sent.' }, 400)
}

const router = createRouter({
  history: createMemoryHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', component: Landing },
    { path: '/report', component: () => import('../src/views/ReportAnonymous.vue') },
    { path: '/track', component: () => import('../src/views/Track.vue') },
    { path: '/feedback', component: () => import('../src/views/ShareFeedback.vue') },
    { path: '/:rest(.*)', redirect: '/' },
  ],
})
i18nReady.then(() => createApp(Preview).use(router).mount('#app'))
