import type { Component } from 'vue'
import { AlarmClockPlus, Banknote, BanknoteX, CalendarClock, FileSignature, HandCoins, HardHat, OctagonAlert, Scale, ShieldAlert, Tag, Thermometer, TreePalm, UserCog, UserX } from 'lucide-vue-next'
import { locale, t } from '../i18n'

export interface Topic { slug: string; name: string; name_ar: string | null }

// Shown in this order: the two direct topics, then most common first. The titles repeat the names in the database so that each has a translation.
/** These always go straight to senior leadership (the server checks it too) */
export const DIRECT_TOPICS = ['theft', 'sexual-harassment']

const known: { slug: string; icon: Component; title: string }[] = [
  { slug: 'theft', icon: BanknoteX, title: 'Theft' },
  { slug: 'sexual-harassment', icon: OctagonAlert, title: 'Sexual harassment' },
  { slug: 'wages', icon: Banknote, title: 'Wages & payroll' },
  { slug: 'overtime', icon: AlarmClockPlus, title: 'Overtime' },
  { slug: 'work-schedule', icon: CalendarClock, title: 'Work schedule' },
  { slug: 'annual-leave', icon: TreePalm, title: 'Annual leave' },
  { slug: 'sick-leave', icon: Thermometer, title: 'Sick leave' },
  { slug: 'harassment', icon: OctagonAlert, title: 'Harassment' },
  { slug: 'discrimination', icon: Scale, title: 'Discrimination' },
  { slug: 'management-conduct', icon: UserCog, title: 'Management conduct' },
  { slug: 'safety', icon: HardHat, title: 'Workplace safety' },
  { slug: 'retaliation', icon: ShieldAlert, title: 'Retaliation' },
  { slug: 'termination', icon: UserX, title: 'Termination' },
  { slug: 'end-of-service', icon: HandCoins, title: 'End of service benefits' },
  { slug: 'contract-documents', icon: FileSignature, title: 'Contract & documents' },
  { slug: 'general', icon: Tag, title: 'General suggestion' },
]

/** A topic renamed in the admin area has no translation and shows its new name */
export const topicName = (c: Topic) => (locale.value === 'ar' && c.name_ar) || t(c.name)

/** Topics as buttons. A suggestion is not something to report, so it stays in the form's list only */
export const topicButtons = (list: Topic[]) => {
  const at = (s: string) => { const i = known.findIndex((k) => k.slug === s); return i < 0 ? known.length : i }
  return list.filter((c) => c.slug !== 'general').sort((a, b) => at(a.slug) - at(b.slug)).map((c) => ({ ...c, icon: known[at(c.slug)]?.icon ?? Tag }))
}
