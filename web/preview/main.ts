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
import App from '../src/App.vue'
import { i18nReady } from '../src/i18n'

const meta = {
  categories: [
    { slug: 'theft', name: 'Theft', name_ar: 'السرقة' },
    { slug: 'sexual-harassment', name: 'Sexual harassment', name_ar: 'التحرش الجنسي' },
    { slug: 'annual-leave', name: 'Annual leave', name_ar: 'الإجازة السنوية' },
    { slug: 'contract-documents', name: 'Contract & documents', name_ar: 'العقد والوثائق' },
    { slug: 'discrimination', name: 'Discrimination', name_ar: 'التمييز' },
    { slug: 'end-of-service', name: 'End of service benefits', name_ar: 'مكافأة نهاية الخدمة' },
    { slug: 'general', name: 'General suggestion', name_ar: 'اقتراح عام' },
    { slug: 'harassment', name: 'Harassment', name_ar: 'التحرش' },
    { slug: 'management-conduct', name: 'Management conduct', name_ar: 'سلوك الإدارة' },
    { slug: 'overtime', name: 'Overtime', name_ar: 'العمل الإضافي' },
    { slug: 'retaliation', name: 'Retaliation', name_ar: 'الانتقام بسبب الشكوى' },
    { slug: 'sick-leave', name: 'Sick leave', name_ar: 'الإجازة المرضية' },
    { slug: 'termination', name: 'Termination', name_ar: 'إنهاء الخدمة' },
    { slug: 'wages', name: 'Wages & payroll', name_ar: 'الأجور والرواتب' },
    { slug: 'work-schedule', name: 'Work schedule', name_ar: 'جدول العمل' },
    { slug: 'safety', name: 'Workplace safety', name_ar: 'السلامة في مكان العمل' },
  ],
  departments: [], stores: [{ id: 1, code: 'S01', name: 'Sample branch', name_ar: 'فرع تجريبي', city: 'Riyadh' }],
  leaders: [{ id: 1, name: 'CEO', title: 'CEO' }, { id: 2, name: 'COO', title: 'COO' }, { id: 3, name: 'CHRO', title: 'CHRO' }, { id: 4, name: 'Operations Director', title: 'Operations Director' }],
}
// The yearly CEO limit, kept only while the page is open
const toCeo: string[] = []
const real = window.fetch.bind(window)
window.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input)
  if (!url.includes('/api/')) return real(input, init)
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  if (url.endsWith('/meta')) return json(meta)
  if (url.endsWith('/complaints/anonymous')) {
    const b = JSON.parse(String(init?.body))
    if (b.leaders.includes(1)) {
      const keys = [`id:${b.employee_no.toUpperCase()}`, `name:${b.reporter_name.toLowerCase()}`]
      if (keys.some((k) => toCeo.includes(k))) return json({ error: 'You can send one complaint a year to the CEO, and you have already sent it. Choose another leader' }, 409)
      toCeo.push(...keys)
    }
    return json({ id: 'WC-SAMPLE01' })
  }
  if (url.endsWith('/feedback')) return json({ ok: true }, 201)
  return json({ error: 'This is a design preview. Nothing is sent.' }, 400)
}

// The preview opens on the page being reviewed; the logo leads to the landing page
const history = createMemoryHistory()
history.replace('/')
const router = createRouter({
  history,
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', component: () => import('../src/views/Home.vue') },
    { path: '/report', component: () => import('../src/views/ReportAnonymous.vue') },
    { path: '/track', component: () => import('../src/views/Track.vue') },
    { path: '/feedback', component: () => import('../src/views/ShareFeedback.vue') },
    { path: '/:rest(.*)', redirect: '/' },
  ],
})
i18nReady.then(() => createApp(App).use(router).mount('#app'))
