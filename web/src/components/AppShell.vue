<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  Bell, BookOpen, FilePlus2, FolderOpen, Heart, Inbox, LayoutGrid, LogOut, Menu, ScrollText, Settings2, Sparkles, Store, Users, X,
} from 'lucide-vue-next'
import { ROLE_LABEL, api, clearCache, fmtDateTime, session } from '../api'
import Logo from './Logo.vue'
import LangSwitch from './LangSwitch.vue'
import { t, ts } from '../i18n'

const router = useRouter()
const role = computed(() => session.user!.role)
const open = ref(false)

// Daily work first: the inbox. Everything else sits under More.
const inboxCount = ref<number | null>(null)
const sections = computed(() => {
  const r = role.value
  const managers = ['hr', 'compliance', 'admin'].includes(r)
  const work = r !== 'employee' ? [{ to: '/cases', label: 'My inbox', icon: Inbox, count: inboxCount.value }] : []
  const mine = [
    { to: '/my/new', label: 'New complaint', icon: FilePlus2 },
    { to: '/my', label: 'My complaints', icon: FolderOpen },
  ]
  const more = [
    ...(managers || r === 'executive' ? [{ to: '/appreciation', label: 'Positive feedback', icon: Heart }] : []),
    ...(managers ? [
      { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
      { to: '/assistant', label: 'Compliance assistant', icon: Sparkles },
      { to: '/knowledge', label: 'Labor knowledge base', icon: BookOpen },
    ] : []),
    ...(r !== 'employee' ? mine : []),
  ]
  const admin = r === 'admin' ? [
    { to: '/admin/stores', label: 'Stores', icon: Store },
    { to: '/admin/users', label: 'Users & departments', icon: Users },
    { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
    { to: '/admin/settings', label: 'Settings', icon: Settings2 },
  ] : []
  if (r === 'employee') return [{ title: 'Complaints', items: mine }]
  return [
    { title: 'Casework', items: work },
    ...(more.length ? [{ title: 'More', items: more }] : []),
    ...(admin.length ? [{ title: 'Administration', items: admin }] : []),
  ]
})
async function loadInboxCount() {
  if (role.value !== 'employee') inboxCount.value = (await api('GET', '/complaints/inbox-count')).count
}

const notifications = ref<{ id: number; title: string; body: string; link: string | null; read: number; created_at: string }[]>([])
const showNotes = ref(false)
const unread = computed(() => notifications.value.filter((n) => !n.read).length)

async function loadNotes() {
  notifications.value = (await api('GET', '/notifications')).notifications
}
async function toggleNotes() {
  showNotes.value = !showNotes.value
  if (showNotes.value && unread.value) {
    await api('POST', '/notifications/read')
    setTimeout(() => notifications.value.forEach((n) => (n.read = 1)), 1500)
  }
}
async function logout() {
  await api('POST', '/auth/logout')
  clearCache()
  session.user = null
  router.push('/login')
}
onMounted(() => { loadNotes(); loadInboxCount() })
// Refresh the badge after each page change (a case sent on leaves the inbox)
const stopWatch = router.afterEach(() => { loadInboxCount().catch(() => {}) })
onUnmounted(stopWatch)
</script>

<template>
  <div class="min-h-dvh md:grid md:grid-cols-[256px_1fr]">
    <aside class="fixed inset-y-0 start-0 z-30 w-[256px] bg-raised border-e border-line flex flex-col transition-transform duration-300 ease-out md:sticky md:top-0 md:h-dvh md:translate-x-0 md:rtl:translate-x-0"
      :class="open ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'">
      <div class="h-16 px-5 flex items-center justify-between">
        <RouterLink to="/" class="rounded-[6px]"><Logo /></RouterLink>
        <button class="btn-quiet h-8 px-2 md:hidden" :aria-label="t('Close menu')" @click="open = false"><X :size="18" :stroke-width="1.5" /></button>
      </div>
      <nav class="flex-1 overflow-y-auto px-3 pb-4">
        <div v-for="(s, i) in sections" :key="s.title" :class="i ? 'mt-6' : 'mt-2'">
          <div class="px-2 mb-2 text-[12px] text-ink-3">{{ t(s.title) }}</div>
          <div class="flex flex-col gap-0.5">
            <RouterLink v-for="item in s.items" :key="item.to" :to="item.to" @click="open = false"
              class="h-9 px-2 rounded-[8px] flex items-center gap-2.5 text-[14px] text-ink-2 transition-colors duration-150 hover:bg-black/[0.04] hover:text-ink"
              exact-active-class="!bg-card !text-ink shadow-[inset_3px_0_0_var(--color-tan),0_1px_2px_rgba(0,0,0,0.06)] rtl:shadow-[inset_-3px_0_0_var(--color-tan),0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-line">
              <component :is="item.icon" :size="16" :stroke-width="1.5" class="shrink-0" />
              {{ t(item.label) }}
              <span v-if="'count' in item && item.count" class="ms-auto min-w-5 h-5 px-1.5 rounded-full bg-accent text-white text-[11px] font-medium inline-flex items-center justify-center tabular-nums">{{ item.count }}</span>
            </RouterLink>
          </div>
        </div>
      </nav>
      <div class="p-3 border-t border-line">
        <div class="px-2 py-1.5">
          <div class="text-[14px] font-medium truncate">{{ session.user!.name }}</div>
          <div class="text-[12px] text-ink-3">{{ t(ROLE_LABEL[role]) }}</div>
        </div>
        <div class="flex gap-1 mt-1">
          <RouterLink to="/password" class="btn-quiet h-8 px-2 text-[13px] flex-1 justify-start">{{ t('Password') }}</RouterLink>
          <button class="btn-quiet h-8 px-2 text-[13px]" @click="logout"><LogOut :size="16" :stroke-width="1.5" class="rtl:-scale-x-100" />{{ t('Sign out') }}</button>
        </div>
      </div>
    </aside>
    <div v-if="open" class="fixed inset-0 z-20 bg-black/20 md:hidden" @click="open = false" />

    <div class="min-w-0 flex flex-col">
      <header class="h-14 px-4 md:px-8 flex items-center justify-between md:justify-end border-b border-line bg-page/75 backdrop-blur sticky top-0 z-10">
        <button class="btn-quiet h-8 px-2 md:hidden" :aria-label="t('Open menu')" @click="open = true"><Menu :size="18" :stroke-width="1.5" /></button>
        <div class="relative flex items-center gap-1">
          <LangSwitch />
          <button class="btn-quiet h-8 px-2 relative" :aria-label="t('Notifications')" @click="toggleNotes">
            <Bell :size="18" :stroke-width="1.5" />
            <span v-if="unread" class="absolute top-1.5 end-1.5 size-2 rounded-full bg-accent ring-2 ring-page" />
          </button>
          <div v-if="showNotes" class="absolute end-0 top-10 w-[360px] max-w-[calc(100vw-32px)] card p-2 z-20 rise">
            <div class="px-2 py-1.5 text-[13px] font-medium">{{ t('Notifications') }}</div>
            <div v-if="!notifications.length" class="px-2 py-6 text-[13px] text-ink-3">{{ t('Nothing new') }}</div>
            <div class="max-h-[420px] overflow-y-auto">
              <RouterLink v-for="n in notifications" :key="n.id" :to="n.link ?? '#'" @click="showNotes = false"
                class="block px-2 py-2 rounded-[8px] hover:bg-raised transition-colors">
                <div class="flex items-start gap-2">
                  <span class="mt-1.5 size-1.5 rounded-full shrink-0" :class="n.read ? 'bg-transparent' : 'bg-accent'" />
                  <div class="min-w-0">
                    <div class="text-[13px] font-medium"><bdi>{{ ts(n.title) }}</bdi></div>
                    <div class="text-[13px] text-ink-2 truncate" dir="auto">{{ ts(n.body) }}</div>
                    <div class="meta mt-0.5">{{ fmtDateTime(n.created_at) }}</div>
                  </div>
                </div>
              </RouterLink>
            </div>
          </div>
        </div>
      </header>
      <main class="flex-1 px-4 md:px-8 py-6 md:py-8 w-full max-w-[1440px]"><slot /></main>
    </div>
  </div>
</template>
