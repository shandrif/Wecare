import { computed } from 'vue'
import { EyeOff, History, Lock, ShieldCheck, UserRoundCheck, UsersRound } from 'lucide-vue-next'
import { locale, t } from '../i18n'

const HEADLINE = 'Your identity is kept confidential. Raise any concern without fear.'
// Written here because the Arabic dictionary only loads when Arabic is chosen
const HEADLINE_AR = 'هويتك محفوظة بسرية تامة. قدّم أي ملاحظة أو شكوى دون خوف.'
/** One sentence per line, so no line breaks mid-thought (। ends a sentence in Hindi and Bangla) */
const sentences = (text: string) => text.match(/[^.।]+[.।]?/g)?.map((x) => x.trim()) ?? [text]
/** The headline in two languages: the visitor's own and Arabic (English when the site is in Arabic) */
export const headlines = computed(() => (locale.value === 'ar'
  ? [{ lang: 'ar', text: HEADLINE_AR }, { lang: 'en', text: HEADLINE }]
  : [{ lang: locale.value as string, text: t(HEADLINE) }, { lang: 'ar', text: HEADLINE_AR }]
).map((h) => ({ lang: h.lang, dir: h.lang === 'ar' ? 'rtl' : 'ltr', lines: sentences(h.text) })))

export const promises = [
  { icon: EyeOff, title: 'Your store and managers never know', body: 'Your store, area manager and regional manager never see who filed or what you wrote.' },
  { icon: UsersRound, title: 'Only a small team sees your name', body: 'Only the people handling your complaint see your name and number, and only so they can reach you.' },
  { icon: UserRoundCheck, title: 'Go straight to leadership', body: 'Prefer HR not to see it? Send your complaint directly to the CEO, COO, CHRO or Operations Director.' },
  { icon: History, title: 'Every view is recorded', body: 'Each time someone opens your complaint it is logged, so access can always be checked.' },
  { icon: Lock, title: 'Kept in private storage', body: 'Your complaint and any files are stored privately and are never shared outside the case team.' },
  { icon: ShieldCheck, title: 'No one should punish you for speaking up', body: 'If anyone treats you badly because you raised a concern, report that too. It will be taken seriously.' },
]
