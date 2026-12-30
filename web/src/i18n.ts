import { computed, ref, shallowRef } from 'vue'

export type Locale = 'en' | 'ar' | 'hi' | 'fil' | 'bn'

/** The languages offered, each named in its own language */
export const LOCALES: { code: Locale; name: string; short: string }[] = [
  { code: 'en', name: 'English', short: 'EN' },
  { code: 'ar', name: 'العربية', short: 'ع' },
  { code: 'hi', name: 'हिन्दी', short: 'हि' },
  { code: 'fil', name: 'Filipino', short: 'FIL' },
  { code: 'bn', name: 'বাংলা', short: 'বা' },
]

// Each dictionary is its own file, loaded only when that language is chosen
const LOADERS: Record<Exclude<Locale, 'en'>, () => Promise<Record<string, string>>> = {
  ar: () => import('./locales/ar').then((m) => m.AR),
  hi: () => import('./locales/hi').then((m) => m.HI),
  fil: () => import('./locales/fil').then((m) => m.FIL),
  bn: () => import('./locales/bn').then((m) => m.BN),
}

const KEY = 'wecare.lang'
const isLocale = (v: unknown): v is Locale => LOCALES.some((l) => l.code === v)

function initial(): Locale {
  const saved = localStorage.getItem(KEY)
  if (isLocale(saved)) return saved
  const nav = navigator.language?.toLowerCase() ?? ''
  if (nav.startsWith('ar')) return 'ar'
  if (nav.startsWith('hi')) return 'hi'
  if (nav.startsWith('fil') || nav.startsWith('tl')) return 'fil'
  if (nav.startsWith('bn')) return 'bn'
  return 'en'
}

export const locale = ref<Locale>('en')
const dict = shallowRef<Record<string, string>>({})
export const isRtl = computed(() => locale.value === 'ar')

function apply(l: Locale) {
  document.documentElement.lang = l
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
}

/** Switch language. The dictionary loads first, so the page never shows a mix of two languages. */
export async function setLocale(l: Locale) {
  const d = l === 'en' ? {} : await LOADERS[l]()
  dict.value = d
  locale.value = l
  localStorage.setItem(KEY, l)
  apply(l)
}

/** Resolves once the saved language is loaded; the app mounts after it */
export const i18nReady = setLocale(initial()).catch(() => setLocale('en'))

/** Dates and numbers: Gregorian calendar and Western digits in every language, so IDs, PINs and figures read the same */
const INTL: Record<Locale, string> = {
  en: 'en-GB', ar: 'ar-SA-u-ca-gregory-nu-latn', hi: 'hi-IN-u-nu-latn', fil: 'fil-PH', bn: 'bn-BD-u-nu-latn',
}
export const intlLocale = computed(() => INTL[locale.value])

/**
 * Interface text. The English string is the key; each dictionary falls back to English.
 * Placeholders like {n} are filled from params.
 */
export function t(text: string, params?: Record<string, string | number>): string {
  let out = dict.value[text] ?? text
  if (params) for (const [k, v] of Object.entries(params)) out = out.split(`{${k}}`).join(String(v))
  return out
}

/** Pick the Arabic name of a record when it has one */
export function pick(en: string | null | undefined, ar: string | null | undefined): string {
  return (locale.value === 'ar' && ar) || en || ''
}

// Text that the server builds with values inside. Each pattern maps to a dictionary entry with placeholders.
const SERVER_PATTERNS: [RegExp, string][] = [
  [/^(.+) is required$/, '{0} is required'],
  [/^(.+) must be at least (\d+) characters$/, '{0} must be at least {1} characters'],
  [/^(.+) must be at most (\d+) characters$/, '{0} must be at most {1} characters'],
  [/^New complaint (\S+)$/, 'New complaint {0}'],
  [/^(.+) is named in (\d+) complaints$/, '{0} is named in {1} complaints'],
  [/^Critical complaint (\S+)$/, 'Critical complaint {0}'],
  [/^New message on (\S+)$/, 'New message on {0}'],
  [/^This case is with (.+)$/, 'This case is with {0}'],
  [/^(\S+) sent to you by (.+)$/, '{0} sent to you by {1}'],
  [/^(\S+): (.+) sent it to (.+)$/, '{0}: {1} sent it to {2}'],
  [/^(\S+): (.+) closed it$/, '{0}: {1} closed it'],
  [/^(\S+) needs your approval to close$/, '{0} needs your approval to close'],
  [/^Complaint (\S+) reopened$/, 'Complaint {0} reopened'],
  [/^Update on (\S+)$/, 'Update on {0}'],
  [/^Case (\S+) assigned to you$/, 'Case {0} assigned to you'],
  [/^Escalated: (\S+)$/, 'Escalated: {0}'],
  [/^Status: (.+)$/, 'Status: {0}'],
  [/^Assigned to (.+)$/, 'Assigned to {0}'],
  [/^(low|medium|high|critical) risk: (.+)$/, '{0} risk: {1}'],
  [/^(.+)\. Needs action now$/, '{0}. Needs action now'],
  [/^(.+)\. Open more than (\d+) days$/, '{0}. Open more than {1} days'],
  [/^Open more than (\d+) days at (\w+) risk: escalated to (.+)$/, 'Open more than {0} days at {1} risk: escalated to {2}'],
  [/^(\d+) open past SLA, 5 points each$/, '{0} open past SLA, 5 points each'],
  [/^(\d+) open, 8 points each$/, '{0} open, 8 points each'],
  [/^(\d+) store and topic pairs, 5 points each$/, '{0} store and topic pairs, 5 points each'],
  [/^(\d+) untriaged after 2 days, 2 points each$/, '{0} untriaged after 2 days, 2 points each'],
  [/^Average ([\d.]+) days, 1 point per day over 14$/, 'Average {0} days, 1 point per day over 14'],
]

/** Translate a fixed string that came from the server (errors, event notes, notifications). Free text written by people passes through. */
export function ts(text: string | null | undefined): string {
  if (!text) return ''
  const d = dict.value
  if (locale.value === 'en') return text
  if (d[text]) return d[text]
  for (const [re, key] of SERVER_PATTERNS) {
    const m = text.match(re)
    if (m && d[key]) {
      // Captured values that are themselves fixed strings (field names, risk levels, status labels) are translated too
      return m.slice(1).reduce((s, v, i) => s.split(`{${i}}`).join(d[v] ?? d[v.charAt(0).toUpperCase() + v.slice(1)] ?? `\u2068${v}\u2069`), d[key])
    }
  }
  return text
}
