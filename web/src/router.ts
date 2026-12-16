import { createRouter, createWebHistory } from 'vue-router'
import { type Role, homeFor, loadSession, session } from './api'

const STAFF: Role[] = ['investigator', 'hr', 'compliance', 'admin', 'executive']
const MANAGERS: Role[] = ['hr', 'compliance', 'admin']

declare module 'vue-router' {
  interface RouteMeta { roles?: Role[]; shell?: boolean }
}

export const router = createRouter({
  history: createWebHistory(),
  // Back/forward returns to where you were; filter or search changes keep the scroll; new pages start at the top
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 }),
  routes: [
    { path: '/', component: () => import('./views/Home.vue') },
    { path: '/login', component: () => import('./views/Login.vue') },
    { path: '/forgot', component: () => import('./views/Forgot.vue') },
    { path: '/reset', component: () => import('./views/Reset.vue') },
    { path: '/report', component: () => import('./views/ReportAnonymous.vue') },
    { path: '/track', component: () => import('./views/Track.vue') },
    { path: '/feedback', component: () => import('./views/ShareFeedback.vue') },
    { path: '/password', component: () => import('./views/ChangePassword.vue'), meta: { roles: [...STAFF, 'employee'], shell: true } },

    { path: '/my', component: () => import('./views/MyComplaints.vue'), meta: { roles: [...STAFF, 'employee'], shell: true } },
    { path: '/my/new', component: () => import('./views/NewComplaint.vue'), meta: { roles: [...STAFF, 'employee'], shell: true } },
    { path: '/my/:id', component: () => import('./views/MyComplaint.vue'), meta: { roles: [...STAFF, 'employee'], shell: true } },

    { path: '/dashboard', component: () => import('./views/Dashboard.vue'), meta: { roles: MANAGERS, shell: true } },
    { path: '/cases', component: () => import('./views/Cases.vue'), meta: { roles: STAFF, shell: true } },
    { path: '/cases/:id', component: () => import('./views/CaseDetail.vue'), meta: { roles: STAFF, shell: true } },
    { path: '/appreciation', component: () => import('./views/FeedbackList.vue'), meta: { roles: [...MANAGERS, 'executive'], shell: true } },
    { path: '/assistant', component: () => import('./views/Assistant.vue'), meta: { roles: MANAGERS, shell: true } },
    { path: '/knowledge', component: () => import('./views/Knowledge.vue'), meta: { roles: MANAGERS, shell: true } },
    { path: '/admin/users', component: () => import('./views/AdminUsers.vue'), meta: { roles: ['admin'], shell: true } },
    { path: '/admin/stores', component: () => import('./views/AdminStores.vue'), meta: { roles: ['admin'], shell: true } },
    { path: '/admin/audit', component: () => import('./views/AdminAudit.vue'), meta: { roles: ['admin'], shell: true } },
    { path: '/admin/settings', component: () => import('./views/AdminSettings.vue'), meta: { roles: ['admin'], shell: true } },
    { path: '/:rest(.*)', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  if (!session.loaded) await loadSession().catch(() => { session.loaded = true })
  const user = session.user
  if (to.meta.roles) {
    if (!user) return { path: '/login', query: { next: to.fullPath } }
    if (user.must_change_password && to.path !== '/password') return '/password'
    if (!to.meta.roles.includes(user.role)) return homeFor(user.role)
  }
  if (to.path === '/login' && user) return homeFor(user.role)
})
